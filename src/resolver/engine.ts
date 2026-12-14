import { LayerRegistry, deriveRiskTier } from '../layers/registry.ts';
import type {
  ConfigRule,
  ConfigSchemaKey,
  ConfigValue,
  DomainConsumerContract,
  DomainName,
  MergeTraceStep,
  ResolvedConfigCell,
  RuntimeContext,
  RuntimeContextInput,
  ScopeLevel,
  ShadowedValue,
} from '../types.ts';
import { resolveRuntimeContext } from './context.ts';

const SCOPE_ORDER: Record<Exclude<ScopeLevel, 'default'>, number> = {
  global: 1,
  region: 2,
  country: 3,
  channel: 4,
};

function cloneValue(value: ConfigValue): ConfigValue {
  return Array.isArray(value) ? [...value] : value;
}

function valuesEqual(a: ConfigValue, b: ConfigValue): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, idx) => v === b[idx]);
  }
  return a === b;
}

function ruleMatchesContext(rule: ConfigRule, ctx: RuntimeContext): boolean {
  const scopeVal = rule.scope.value.toLowerCase();
  let scopeMatch = false;
  switch (rule.scope.level) {
    case 'global':
      scopeMatch = scopeVal === 'global' || scopeVal === '*';
      break;
    case 'region':
      scopeMatch = scopeVal === ctx.region.toLowerCase();
      break;
    case 'country':
      scopeMatch = scopeVal === ctx.country.toLowerCase();
      break;
    case 'channel':
      scopeMatch = scopeVal === ctx.channel.toLowerCase();
      break;
  }
  if (!scopeMatch) return false;

  if (rule.facets?.industry && rule.facets.industry !== ctx.industry) {
    return false;
  }
  if (rule.facets?.user_state && rule.facets.user_state !== ctx.user_state) {
    return false;
  }
  if (
    rule.facets?.campaign_stage &&
    rule.facets.campaign_stage !== ctx.campaign_stage
  ) {
    return false;
  }
  return true;
}

function facetSpecificity(rule: ConfigRule): number {
  let count = 0;
  if (rule.facets?.industry) count++;
  if (rule.facets?.user_state) count++;
  if (rule.facets?.campaign_stage) count++;
  return count;
}

function formatScopeLabel(rule: ConfigRule): string {
  const base =
    rule.scope.level === 'global'
      ? 'global'
      : `${rule.scope.level}:${rule.scope.value}`;
  const facetParts: string[] = [];
  if (rule.facets?.industry) facetParts.push(`ind=${rule.facets.industry}`);
  if (rule.facets?.user_state) facetParts.push(`user=${rule.facets.user_state}`);
  if (rule.facets?.campaign_stage) {
    facetParts.push(`stage=${rule.facets.campaign_stage}`);
  }
  return facetParts.length > 0 ? `${base}[${facetParts.join(',')}]` : base;
}

/**
 * Resolves a single ConfigSchemaKey across the deterministic inheritance hierarchy:
 * schema default -> global -> region -> country -> channel
 * Applies explicit per-field merge strategies and records exact cell-level provenance.
 */
export function resolveSchemaCell(
  schema: ConfigSchemaKey,
  allRules: readonly ConfigRule[],
  ctx: RuntimeContext,
): ResolvedConfigCell {
  const matchingRules = allRules
    .filter((r) => r.key === schema.key && ruleMatchesContext(r, ctx))
    .sort((a, b) => {
      const scopeDiff =
        SCOPE_ORDER[a.scope.level] - SCOPE_ORDER[b.scope.level];
      if (scopeDiff !== 0) return scopeDiff;
      const facetDiff = facetSpecificity(a) - facetSpecificity(b);
      if (facetDiff !== 0) return facetDiff;
      return a.id.localeCompare(b.id);
    });

  let currentValue = cloneValue(schema.default_value);
  let winningScope: ScopeLevel = 'default';
  let winningScopeLabel = 'schema:default';
  let effectiveOwner = schema.owner;
  let effectiveTtl = schema.ttl_or_review_date;
  let lockReason: string | undefined;
  const blockedAdditions: string[] = [];
  const shadowedValues: ShadowedValue[] = [];
  const mergeTrace: MergeTraceStep[] = [
    {
      scope_level: 'default',
      scope_label: 'schema:default',
      input_value: cloneValue(schema.default_value),
      resulting_value: cloneValue(currentValue),
      action: 'seed',
      note: `Seeded default (${schema.merge_strategy})`,
    },
  ];

  // Enforce floor even at seed time for locked_floor numeric schemas
  if (
    schema.merge_strategy === 'locked_floor' &&
    typeof schema.floor_value === 'number' &&
    typeof currentValue === 'number' &&
    currentValue < schema.floor_value
  ) {
    currentValue = schema.floor_value;
    lockReason = `Enforced schema locked floor (${schema.floor_value})`;
  }
  if (
    schema.merge_strategy === 'locked_floor' &&
    schema.floor_items &&
    Array.isArray(currentValue)
  ) {
    const mergedFloor = Array.from(
      new Set([...schema.floor_items, ...currentValue]),
    );
    currentValue = mergedFloor;
  }

  for (const rule of matchingRules) {
    const scopeLabel = formatScopeLabel(rule);
    const inputVal = cloneValue(rule.value);

    switch (schema.merge_strategy) {
      case 'override': {
        if (!valuesEqual(currentValue, inputVal)) {
          shadowedValues.push({
            scope_level: winningScope,
            scope_label: winningScopeLabel,
            value: cloneValue(currentValue),
            reason: `Overridden by ${scopeLabel}`,
          });
        }
        currentValue = inputVal;
        winningScope = rule.scope.level;
        winningScopeLabel = scopeLabel;
        effectiveOwner = rule.owner || effectiveOwner;
        effectiveTtl = rule.ttl_or_review_date || effectiveTtl;
        mergeTrace.push({
          scope_level: rule.scope.level,
          scope_label: scopeLabel,
          input_value: inputVal,
          resulting_value: cloneValue(currentValue),
          action: 'override',
          note: rule.rationale || `Overridden at ${scopeLabel}`,
        });
        break;
      }

      case 'additive_union': {
        const baseArr = Array.isArray(currentValue) ? currentValue : [];
        const addArr = Array.isArray(inputVal) ? inputVal : [];
        const nextArr = [...baseArr];
        const added: string[] = [];
        for (const item of addArr) {
          if (!nextArr.includes(item)) {
            nextArr.push(item);
            added.push(item);
          }
        }
        currentValue = nextArr;
        if (added.length > 0) {
          winningScope = rule.scope.level;
          winningScopeLabel = scopeLabel;
          effectiveOwner = rule.owner || effectiveOwner;
        }
        mergeTrace.push({
          scope_level: rule.scope.level,
          scope_label: scopeLabel,
          input_value: inputVal,
          resulting_value: cloneValue(currentValue),
          action: added.length > 0 ? 'union' : 'unchanged',
          note:
            added.length > 0
              ? `Added [${added.join(', ')}] via additive_union`
              : `No new items added by ${scopeLabel}`,
        });
        break;
      }

      case 'restricted_intersect': {
        const parentArr = Array.isArray(currentValue) ? currentValue : [];
        const childArr = Array.isArray(inputVal) ? inputVal : [];
        const childSet = new Set(childArr);
        const parentSet = new Set(parentArr);

        // Child can subtract parent items, NEVER introduce items missing from parent
        const intersected = parentArr.filter((item) => childSet.has(item));
        const rejectedExpansion = childArr.filter(
          (item) => !parentSet.has(item),
        );
        const removedItems = parentArr.filter((item) => !childSet.has(item));

        if (rejectedExpansion.length > 0) {
          blockedAdditions.push(...rejectedExpansion);
        }

        const prevSnapshot = cloneValue(currentValue);
        currentValue = intersected;
        if (!valuesEqual(prevSnapshot, currentValue)) {
          shadowedValues.push({
            scope_level: winningScope,
            scope_label: winningScopeLabel,
            value: prevSnapshot,
            reason: `Narrowed at ${scopeLabel} (removed: ${removedItems.join(', ') || 'none'})`,
          });
          winningScope = rule.scope.level;
          winningScopeLabel = scopeLabel;
          effectiveOwner = rule.owner || effectiveOwner;
        }

        mergeTrace.push({
          scope_level: rule.scope.level,
          scope_label: scopeLabel,
          input_value: inputVal,
          resulting_value: cloneValue(currentValue),
          action:
            rejectedExpansion.length > 0
              ? 'blocked_expansion'
              : removedItems.length > 0
                ? 'intersect'
                : 'unchanged',
          note:
            rejectedExpansion.length > 0
              ? `Narrowed parent list; blocked unauthorized expansion [${rejectedExpansion.join(', ')}]`
              : removedItems.length > 0
                ? `Subtracted [${removedItems.join(', ')}] from parent allowlist`
                : `Kept parent allowlist intact`,
          ...(rejectedExpansion.length > 0
            ? { blocked_items: rejectedExpansion }
            : {}),
        });
        break;
      }

      case 'locked_floor': {
        if (typeof currentValue === 'number' && typeof inputVal === 'number') {
          const floor = Math.max(
            currentValue,
            schema.floor_value ?? Number.NEGATIVE_INFINITY,
          );
          if (inputVal < floor) {
            const msg = `Blocked downgrade to ${inputVal} at ${scopeLabel}; locked floor is ${floor}`;
            lockReason = msg;
            shadowedValues.push({
              scope_level: rule.scope.level,
              scope_label: scopeLabel,
              value: inputVal,
              reason: msg,
            });
            mergeTrace.push({
              scope_level: rule.scope.level,
              scope_label: scopeLabel,
              input_value: inputVal,
              resulting_value: floor,
              action: 'locked_clamp',
              note: msg,
            });
          } else if (inputVal > floor) {
            shadowedValues.push({
              scope_level: winningScope,
              scope_label: winningScopeLabel,
              value: floor,
              reason: `Raised floor from ${floor} to ${inputVal} at ${scopeLabel}`,
            });
            currentValue = inputVal;
            winningScope = rule.scope.level;
            winningScopeLabel = scopeLabel;
            effectiveOwner = rule.owner || effectiveOwner;
            lockReason = `Raised locked floor to ${inputVal} at ${scopeLabel}`;
            mergeTrace.push({
              scope_level: rule.scope.level,
              scope_label: scopeLabel,
              input_value: inputVal,
              resulting_value: inputVal,
              action: 'override',
              note: `Strengthened floor to ${inputVal}`,
            });
          } else {
            mergeTrace.push({
              scope_level: rule.scope.level,
              scope_label: scopeLabel,
              input_value: inputVal,
              resulting_value: floor,
              action: 'unchanged',
              note: `Matches active locked floor ${floor}`,
            });
          }
        } else if (Array.isArray(currentValue) && Array.isArray(inputVal)) {
          const required = new Set([
            ...(schema.floor_items ?? []),
            ...currentValue,
          ]);
          const missing = Array.from(required).filter(
            (item) => !inputVal.includes(item),
          );
          const merged = Array.from(new Set([...required, ...inputVal]));
          if (missing.length > 0) {
            lockReason = `Preserved locked floor items [${missing.join(', ')}] ignored by ${scopeLabel}`;
          }
          currentValue = merged;
          winningScope = rule.scope.level;
          winningScopeLabel = scopeLabel;
          mergeTrace.push({
            scope_level: rule.scope.level,
            scope_label: scopeLabel,
            input_value: inputVal,
            resulting_value: cloneValue(currentValue),
            action: missing.length > 0 ? 'locked_clamp' : 'union',
            note:
              missing.length > 0
                ? lockReason!
                : `Preserved all floor items at ${scopeLabel}`,
          });
        }
        break;
      }
    }
  }

  return {
    key: schema.key,
    value: currentValue,
    layer: schema.layer,
    owning_domain: schema.owning_domain,
    merge_strategy: schema.merge_strategy,
    blast_radius: schema.blast_radius,
    risk_tier: deriveRiskTier(schema.blast_radius, schema.risk_tier),
    effective_owner: effectiveOwner,
    ttl_or_review_date: effectiveTtl,
    sourceProvenance: {
      winning_scope: winningScope,
      winning_scope_label: winningScopeLabel,
      merge_trace: mergeTrace,
      shadowed_values: shadowedValues,
      ...(lockReason ? { lock_reason: lockReason } : {}),
      blocked_additions: blockedAdditions,
      context_hash: ctx.context_hash,
    },
  };
}

export interface ResolutionSnapshot {
  runtime_context: RuntimeContext;
  cells: ResolvedConfigCell[];
  by_key: Record<string, ResolvedConfigCell>;
}

/**
 * Single-pass resolution across every registered key for a RuntimeContextInput.
 */
export function resolveAllForContext(
  registry: LayerRegistry,
  rules: readonly ConfigRule[],
  contextInput: RuntimeContextInput | RuntimeContext,
): ResolutionSnapshot {
  const ctx: RuntimeContext =
    'context_hash' in contextInput
      ? contextInput
      : resolveRuntimeContext(contextInput);

  const cells = registry
    .all()
    .map((schema) => resolveSchemaCell(schema, rules, ctx));

  const by_key: Record<string, ResolvedConfigCell> = {};
  for (const cell of cells) {
    by_key[cell.key] = cell;
  }

  return {
    runtime_context: ctx,
    cells,
    by_key,
  };
}

/**
 * Projects resolved configuration to a specific domain consumer DTO.
 * Strips internal rule/node IDs and inheritance traces so product code consumes
 * only typed values, context_hash, and ownership contracts — never brittle node IDs.
 */
export function projectToDomainConsumer(
  snapshot: ResolutionSnapshot,
  domain: DomainName,
): DomainConsumerContract {
  const values: Record<string, ConfigValue> = {};
  const metadata: DomainConsumerContract['metadata'] = {};

  for (const cell of snapshot.cells) {
    if (cell.owning_domain !== domain) continue;
    values[cell.key] = cloneValue(cell.value);
    metadata[cell.key] = {
      layer: cell.layer,
      risk_tier: cell.risk_tier,
      effective_owner: cell.effective_owner,
      locked: Boolean(cell.sourceProvenance.lock_reason),
    };
  }

  return {
    domain,
    context_hash: snapshot.runtime_context.context_hash,
    runtime_context: snapshot.runtime_context,
    values,
    metadata,
  };
}
