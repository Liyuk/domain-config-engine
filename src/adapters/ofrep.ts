import { LayerRegistry } from '../layers/registry.ts';
import { resolveAllForContext } from '../resolver/engine.ts';
import type {
  ConfigRule,
  OfrepBulkBundle,
  OfrepEvaluationResult,
  RuntimeContext,
  RuntimeContextInput,
} from '../types.ts';
import { hashObject } from '../utils/hash.ts';

/**
 * Exports a resolved configuration cell as an OpenFeature Remote Evaluation Protocol (OFREP v1)
 * compliant payload without leaking raw internal hierarchy node IDs.
 */
export function evaluateOfrepKey(
  registry: LayerRegistry,
  rules: readonly ConfigRule[],
  key: string,
  contextInput: RuntimeContextInput | RuntimeContext,
): OfrepEvaluationResult {
  const schema = registry.getOrThrow(key);
  const snapshot = resolveAllForContext(registry, rules, contextInput);
  const cell = snapshot.by_key[key]!;

  const reason: OfrepEvaluationResult['reason'] =
    cell.sourceProvenance.winning_scope === 'default'
      ? 'DEFAULT'
      : cell.layer === 'capability' && cell.value === false
        ? 'DISABLED'
        : 'TARGETING_MATCH';

  const variantScope = cell.sourceProvenance.winning_scope_label.replace(
    /[^a-zA-Z0-9:._-]/g,
    '_',
  );

  return {
    key: cell.key,
    value: cell.value,
    reason,
    variant: `${variantScope}#${snapshot.runtime_context.context_hash.slice(0, 8)}`,
    metadata: {
      layer: schema.layer,
      owning_domain: schema.owning_domain,
      merge_strategy: schema.merge_strategy,
      blast_radius: schema.blast_radius,
      risk_tier: cell.risk_tier,
      effective_owner: cell.effective_owner,
      context_hash: snapshot.runtime_context.context_hash,
      winning_scope: cell.sourceProvenance.winning_scope,
      ...(cell.sourceProvenance.lock_reason
        ? { lock_reason: cell.sourceProvenance.lock_reason }
        : {}),
    },
  };
}

export function evaluateOfrepBulk(
  registry: LayerRegistry,
  rules: readonly ConfigRule[],
  contextInput: RuntimeContextInput | RuntimeContext,
): OfrepBulkBundle {
  const snapshot = resolveAllForContext(registry, rules, contextInput);
  const snapshot_hash = hashObject(rules);
  const flags = snapshot.cells.map((cell) =>
    evaluateOfrepKey(registry, rules, cell.key, snapshot.runtime_context),
  );

  return {
    spec: 'ofrep-v1',
    snapshot_hash,
    context_hash: snapshot.runtime_context.context_hash,
    flags,
  };
}
