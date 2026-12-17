import { LayerRegistry } from '../layers/registry.ts';
import { buildStandardMatrixContexts } from '../resolver/context.ts';
import { resolveAllForContext } from '../resolver/engine.ts';
import type {
  BlastRadius,
  BlastRadiusMatrixDiff,
  CellKeyDiff,
  ConfigRule,
  DomainName,
  MatrixCellDiff,
  RiskTier,
  RuntimeContext,
} from '../types.ts';
import { canonicalJson } from '../utils/hash.ts';

const RISK_RANK: Record<RiskTier | 'none', number> = {
  none: 0,
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

export function computeBlastRadiusDiff(
  registry: LayerRegistry,
  baselineRules: readonly ConfigRule[],
  proposedRules: readonly ConfigRule[],
  contexts?: RuntimeContext[],
): BlastRadiusMatrixDiff {
  const matrix =
    contexts ??
    buildStandardMatrixContexts({
      industries: ['retail', 'digital_goods', 'b2b'],
      user_states: ['anonymous'],
    });

  const cells: MatrixCellDiff[] = [];
  const affectedMarkets = new Set<string>();
  const affectedDomains = new Set<DomainName>();
  let changedCells = 0;
  let criticalCellsTouched = 0;
  let highCellsTouched = 0;
  let silent200Count = 0;

  for (const ctx of matrix) {
    const beforeSnap = resolveAllForContext(registry, baselineRules, ctx);
    const afterSnap = resolveAllForContext(registry, proposedRules, ctx);

    const keyDiffs: CellKeyDiff[] = [];
    const silent200Errors: string[] = [];
    const tags = new Set<BlastRadius>();
    let highestRisk: RiskTier | 'none' = 'none';

    for (const schema of registry.all()) {
      const beforeCell = beforeSnap.by_key[schema.key]!;
      const afterCell = afterSnap.by_key[schema.key]!;

      const valueChanged =
        canonicalJson(beforeCell.value) !== canonicalJson(afterCell.value);
      const expansionBlocked = afterCell.sourceProvenance.blocked_additions.length > 0;
      const lockedClamped = afterCell.sourceProvenance.merge_trace.some(
        (step) => step.action === 'locked_clamp',
      );

      if (valueChanged || expansionBlocked || lockedClamped) {
        keyDiffs.push({
          key: schema.key,
          layer: schema.layer,
          owning_domain: schema.owning_domain,
          blast_radius: schema.blast_radius,
          risk_tier: afterCell.risk_tier,
          before: beforeCell.value,
          after: afterCell.value,
          winning_scope_before: beforeCell.sourceProvenance.winning_scope_label,
          winning_scope_after: afterCell.sourceProvenance.winning_scope_label,
          blocked_additions: afterCell.sourceProvenance.blocked_additions,
          ...(afterCell.sourceProvenance.lock_reason
            ? { lock_reason: afterCell.sourceProvenance.lock_reason }
            : {}),
        });
        tags.add(schema.blast_radius);
        affectedDomains.add(schema.owning_domain);
        if (RISK_RANK[afterCell.risk_tier] > RISK_RANK[highestRisk]) {
          highestRisk = afterCell.risk_tier;
        }
      }

      // Check Silent 200-OK risk on proposed snapshot
      const checkoutEnabled = Boolean(
        afterSnap.by_key['trade.checkout.enabled']?.value ??
          afterSnap.by_key['commerce.checkout.enabled']?.value ??
          true,
      );
      if (
        schema.layer === 'presentation' &&
        schema.required_contract_fields &&
        checkoutEnabled &&
        Array.isArray(afterCell.value)
      ) {
        const missing = schema.required_contract_fields.filter(
          (req) => !(afterCell.value as string[]).includes(req),
        );
        if (missing.length > 0 && !schema.fallback_behavior) {
          silent200Errors.push(
            `Drops [${missing.join(', ')}] in ${schema.key} while checkout is enabled`,
          );
        }
      }
      if (
        (schema.key === 'funds.payment.allowed_methods' ||
          schema.key === 'commerce.payment.allowed_methods') &&
        checkoutEnabled &&
        Array.isArray(afterCell.value) &&
        afterCell.value.length === 0
      ) {
        silent200Errors.push('Zero payment methods survive restricted_intersect');
      }
    }

    const changed = keyDiffs.length > 0 || silent200Errors.length > 0;
    if (changed) {
      changedCells++;
      affectedMarkets.add(ctx.country);
      if (highestRisk === 'critical') criticalCellsTouched++;
      if (highestRisk === 'high') highCellsTouched++;
      if (silent200Errors.length > 0) silent200Count++;
    }

    cells.push({
      context: ctx,
      changed,
      highest_risk_tier: highestRisk,
      blast_radius_tags: Array.from(tags),
      key_diffs: keyDiffs,
      silent_200_errors: silent200Errors,
    });
  }

  return {
    total_cells: matrix.length,
    changed_cells: changedCells,
    critical_cells_touched: criticalCellsTouched,
    high_cells_touched: highCellsTouched,
    affected_markets: Array.from(affectedMarkets).sort(),
    affected_domains: Array.from(affectedDomains).sort(),
    silent_200_count: silent200Count,
    cells,
  };
}
