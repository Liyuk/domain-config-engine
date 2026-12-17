import { LayerRegistry, isValueTypeCompatible } from '../layers/registry.ts';
import { evaluateDomainPipeline } from '../orchestration/pipeline.ts';
import { buildStandardMatrixContexts } from '../resolver/context.ts';
import { resolveAllForContext } from '../resolver/engine.ts';
import type {
  CampaignStage,
  ConfigRule,
  ConfigSchemaKey,
  ConfigValue,
  ExplanationCostBreakdown,
  LintDiagnostic,
  LintReport,
  PromotionCandidate,
  RuntimeContext,
} from '../types.ts';
import { canonicalJson } from '../utils/hash.ts';

export const EXPLANATION_COST_WARN = 12;
export const EXPLANATION_COST_FAIL = 20;

const SHADOW_EXPR_PATTERNS: readonly RegExp[] = [
  /\b(price|subtotal|total|discount|refund|tax|balance)\s*[*+\-/=]/i,
  /\b(eval|exec|function|return|sql|select|update|insert|delete)\s*\(/i,
  /\b(if|else|while|for)\s*\(/i,
  /=>/,
  /\$\{[^}]+\}/,
];

/**
 * Legacy commerce.* / growth.* / orchestration.checkout.* schemas recognized so external
 * v1.x rulesets (e.g. legacy sample-rules.json) still pass strict validation cleanly.
 */
const LEGACY_COMPAT_SCHEMAS: Readonly<Record<string, ConfigSchemaKey>> = {
  'commerce.checkout.enabled': {
    key: 'commerce.checkout.enabled',
    owning_domain: 'commerce',
    layer: 'capability',
    merge_strategy: 'override',
    value_type: 'boolean',
    ttl_or_review_date: '2027-06-30',
    blast_radius: 'money',
    carrier_type: 'parameter',
    owner: 'commerce-core-lead',
    default_value: true,
    description: 'Legacy alias for trade.checkout.enabled.',
  },
  'commerce.bnpl.enabled': {
    key: 'commerce.bnpl.enabled',
    owning_domain: 'commerce',
    layer: 'capability',
    merge_strategy: 'override',
    value_type: 'boolean',
    ttl_or_review_date: '2027-06-30',
    blast_radius: 'money',
    carrier_type: 'parameter',
    owner: 'commerce-payments-lead',
    default_value: false,
    description: 'Legacy alias for trade.bnpl.enabled.',
  },
  'commerce.checkout.currency': {
    key: 'commerce.checkout.currency',
    owning_domain: 'commerce',
    layer: 'business_policy',
    merge_strategy: 'override',
    value_type: 'string',
    ttl_or_review_date: '2027-12-31',
    blast_radius: 'money',
    carrier_type: 'parameter',
    owner: 'commerce-settlement-lead',
    default_value: 'USD',
    description: 'Legacy alias for trade.checkout.currency.',
  },
  'commerce.payment.allowed_methods': {
    key: 'commerce.payment.allowed_methods',
    owning_domain: 'commerce',
    layer: 'business_policy',
    merge_strategy: 'restricted_intersect',
    value_type: 'string_array',
    ttl_or_review_date: '2027-06-30',
    blast_radius: 'money',
    carrier_type: 'parameter',
    owner: 'commerce-payments-lead',
    default_value: ['card', 'apple_pay', 'google_pay', 'paypal', 'cod', 'konbini', 'paynow', 'sepa'],
    description: 'Legacy alias for funds.payment.allowed_methods.',
  },
  'commerce.tax.display_mode': {
    key: 'commerce.tax.display_mode',
    owning_domain: 'commerce',
    layer: 'business_policy',
    merge_strategy: 'override',
    value_type: 'string',
    ttl_or_review_date: '2027-12-31',
    blast_radius: 'money',
    carrier_type: 'parameter',
    owner: 'commerce-tax-lead',
    default_value: 'tax_exclusive',
    description: 'Legacy alias for trade.tax.display_mode.',
  },
  'commerce.fraud.verification_floor': {
    key: 'commerce.fraud.verification_floor',
    owning_domain: 'commerce',
    layer: 'business_policy',
    merge_strategy: 'locked_floor',
    value_type: 'number',
    floor_value: 2,
    ttl_or_review_date: '2027-12-31',
    blast_radius: 'safety',
    carrier_type: 'parameter',
    owner: 'commerce-risk-lead',
    default_value: 2,
    description: 'Legacy alias for funds.fraud.verification_floor.',
  },
  'commerce.cod.max_order_idr': {
    key: 'commerce.cod.max_order_idr',
    owning_domain: 'commerce',
    layer: 'business_policy',
    merge_strategy: 'override',
    value_type: 'number',
    ttl_or_review_date: '2027-12-31',
    blast_radius: 'money',
    carrier_type: 'parameter',
    owner: 'commerce-risk-lead',
    default_value: 1500000,
    description: 'Legacy IDR COD order ceiling.',
  },
  'commerce.refund.auto_approve_window_hours': {
    key: 'commerce.refund.auto_approve_window_hours',
    owning_domain: 'commerce',
    layer: 'business_policy',
    merge_strategy: 'override',
    value_type: 'number',
    ttl_or_review_date: '2027-06-30',
    blast_radius: 'money',
    carrier_type: 'parameter',
    owner: 'commerce-settlement-lead',
    default_value: 12,
    description: 'Legacy alias for trade.refund.auto_approve_window_hours.',
  },
  'growth.campaign.banner_variant': {
    key: 'growth.campaign.banner_variant',
    owning_domain: 'growth',
    layer: 'business_policy',
    merge_strategy: 'override',
    value_type: 'string',
    ttl_or_review_date: '2027-06-30',
    blast_radius: 'entitlement',
    carrier_type: 'parameter',
    owner: 'growth-lifecycle-lead',
    default_value: 'evergreen_standard',
    description: 'Legacy alias for marketing.campaign.banner_variant.',
  },
  'orchestration.checkout.stages': {
    key: 'orchestration.checkout.stages',
    owning_domain: 'operations',
    layer: 'orchestration',
    merge_strategy: 'override',
    value_type: 'stage_list',
    required_stages: ['resolve_context', 'policy_eval', 'protocol_shape', 'render'],
    ttl_or_review_date: '2027-06-30',
    blast_radius: 'money',
    carrier_type: 'protocol_shape',
    owner: 'ops-platform-architect',
    default_value: ['resolve_context', 'policy_eval', 'inventory_reserve', 'protocol_shape', 'render'],
    description: 'Legacy alias for orchestration.order.stages.',
  },
};

function resolveSchemaForLint(
  registry: LayerRegistry,
  key: string,
): ConfigSchemaKey | undefined {
  return registry.get(key) ?? LEGACY_COMPAT_SCHEMAS[key];
}

function containsShadowExpression(value: ConfigValue): boolean {
  const texts = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? [value]
      : [];
  for (const text of texts) {
    if (SHADOW_EXPR_PATTERNS.some((re) => re.test(text))) {
      return true;
    }
  }
  return false;
}

export function computeExplanationCost(
  rule: ConfigRule,
  schema: ConfigSchemaKey | undefined,
): ExplanationCostBreakdown {
  const facetCount =
    (rule.facets?.industry ? 1 : 0) +
    (rule.facets?.user_state ? 1 : 0) +
    (rule.facets?.campaign_stage ? 1 : 0);

  const conditionDepth = rule.condition_depth ?? (facetCount > 0 ? facetCount : 1);
  const crossDomainCount = rule.cross_domain_refs?.length ?? 0;
  const coupledFieldsCount = rule.coupled_fields?.length ?? 0;
  const externalDepsCount = rule.external_state_deps?.length ?? 0;
  const hasExpr =
    containsShadowExpression(rule.value) ||
    (schema?.layer === 'presentation' &&
      /(price_calc|settlement|refund|discount_math|inventory_lock)/i.test(
        canonicalJson(rule.value),
      ));

  const condition_depth_score = conditionDepth * 3;
  const cross_domain_score = crossDomainCount * 5;
  const coupled_fields_score = coupledFieldsCount * 2;
  const expr_mutation_score = hasExpr ? 10 : 0;
  const external_deps_score = externalDepsCount * 4;

  const total_score =
    condition_depth_score +
    cross_domain_score +
    coupled_fields_score +
    expr_mutation_score +
    external_deps_score;

  const status =
    total_score > EXPLANATION_COST_FAIL
      ? 'fail'
      : total_score > EXPLANATION_COST_WARN
        ? 'warn'
        : 'pass';

  return {
    rule_id: rule.id,
    key: rule.key,
    condition_depth_score,
    cross_domain_score,
    coupled_fields_score,
    expr_mutation_score,
    external_deps_score,
    total_score,
    threshold: EXPLANATION_COST_FAIL,
    status,
  };
}

export function detectSharedCorePromotions(
  registry: LayerRegistry,
  rules: readonly ConfigRule[],
): PromotionCandidate[] {
  const candidates: PromotionCandidate[] = [];

  for (const schema of registry.all()) {
    const regionalRules = rules.filter(
      (r) =>
        r.key === schema.key &&
        (r.scope.level === 'country' || r.scope.level === 'region') &&
        !r.facets?.user_state &&
        !r.facets?.campaign_stage,
    );

    const globalRule = rules.find(
      (r) =>
        r.key === schema.key &&
        r.scope.level === 'global' &&
        !r.facets?.industry &&
        !r.facets?.user_state &&
        !r.facets?.campaign_stage,
    );

    const byValue = new Map<
      string,
      { value: ConfigValue; markets: Set<string>; ruleIds: string[] }
    >();

    for (const rule of regionalRules) {
      const valueKey = canonicalJson(rule.value);
      if (globalRule && canonicalJson(globalRule.value) === valueKey) {
        continue;
      }
      if (!globalRule && canonicalJson(schema.default_value) === valueKey) {
        continue;
      }

      let bucket = byValue.get(valueKey);
      if (!bucket) {
        bucket = {
          value: Array.isArray(rule.value) ? [...rule.value] : rule.value,
          markets: new Set<string>(),
          ruleIds: [],
        };
        byValue.set(valueKey, bucket);
      }
      bucket.markets.add(`${rule.scope.level}:${rule.scope.value}`);
      bucket.ruleIds.push(rule.id);
    }

    for (const bucket of byValue.values()) {
      if (bucket.markets.size >= 3) {
        const markets = Array.from(bucket.markets).sort();
        candidates.push({
          key: schema.key,
          owning_domain: schema.owning_domain,
          layer: schema.layer,
          value: bucket.value,
          matching_markets: markets,
          matching_rule_ids: bucket.ruleIds,
          recommended_target_scope: 'global',
          rationale: `Identical override value (${JSON.stringify(bucket.value)}) appears across ${markets.length} markets (${markets.join(', ')}) — stabilized >= 3 contexts and eligible for Shared-Core promotion.`,
        });
      }
    }
  }

  return candidates;
}

export function promoteSharedCore(
  registry: LayerRegistry,
  rules: readonly ConfigRule[],
  candidateKey: string,
  options?: { owner?: string; ttl_or_review_date?: string },
): { updatedRules: ConfigRule[]; promoted: PromotionCandidate | null } {
  const candidates = detectSharedCorePromotions(registry, rules);
  const target = candidates.find((c) => c.key === candidateKey);
  if (!target) {
    return { updatedRules: [...rules], promoted: null };
  }
  const schema = registry.getOrThrow(candidateKey);
  const retireSet = new Set(target.matching_rule_ids);
  const filtered = rules.filter(
    (r) =>
      !retireSet.has(r.id) &&
      !(r.key === candidateKey && r.scope.level === 'global' && !r.facets),
  );

  const promotedGlobalRule: ConfigRule = {
    id: `promoted-global-${candidateKey.replace(/\./g, '-')}`,
    key: candidateKey,
    author_domain: schema.owning_domain,
    scope: { level: 'global', value: 'global' },
    value: Array.isArray(target.value) ? [...target.value] : target.value,
    owner: options?.owner ?? schema.owner,
    ttl_or_review_date: options?.ttl_or_review_date ?? schema.ttl_or_review_date,
    rationale: `Promoted shared core from ${target.matching_markets.join(', ')} (>= 3 stabilized markets).`,
    hits_30d: 1000,
  };

  return {
    updatedRules: [promotedGlobalRule, ...filtered],
    promoted: target,
  };
}

export interface LintOptions {
  referenceDate?: string;
  contexts?: RuntimeContext[];
  orderGrossUsd?: number;
}

export function lintConfiguration(
  registry: LayerRegistry,
  rules: readonly ConfigRule[],
  options?: LintOptions,
): LintReport {
  const referenceDate = options?.referenceDate ?? '2026-12-14';
  const orderGrossUsd = options?.orderGrossUsd ?? 200;

  let contexts: RuntimeContext[];
  if (options?.contexts) {
    contexts = options.contexts;
  } else {
    const stages = new Set<CampaignStage>(['baseline']);
    for (const r of rules) {
      if (r.facets?.campaign_stage) {
        stages.add(r.facets.campaign_stage);
      }
    }
    contexts = [];
    for (const stage of stages) {
      contexts.push(
        ...buildStandardMatrixContexts({
          industries: ['retail'],
          user_states: ['anonymous'],
          campaign_stage: stage,
        }),
      );
    }
  }

  const diagnostics: LintDiagnostic[] = [];
  const explanationCosts: ExplanationCostBreakdown[] = [];

  // 1. Schema-level checks (missing owner, missing TTL, missing floor, missing fallback)
  for (const schema of registry.all()) {
    if (
      (schema.blast_radius === 'safety' || schema.blast_radius === 'privacy') &&
      schema.merge_strategy === 'override' &&
      schema.value_type === 'number'
    ) {
      diagnostics.push({
        code: 'DCE_MISSING_LOCKED_FLOOR',
        severity: 'error',
        key: schema.key,
        domain: schema.owning_domain,
        layer: schema.layer,
        message: `Safety/privacy numeric key "${schema.key}" uses "override" instead of "locked_floor", allowing child markets to weaken security controls.`,
        remediation: `Change merge_strategy to "locked_floor" and declare floor_value.`,
        triage_target: 'configuration',
      });
    }

    if (schema.default_value === undefined || schema.default_value === null) {
      diagnostics.push({
        code: 'DCE_MISSING_DEFAULT',
        severity: 'error',
        key: schema.key,
        domain: schema.owning_domain,
        layer: schema.layer,
        message: `Schema key "${schema.key}" lacks a safe fallback default_value.`,
        remediation: `Provide a deterministic non-null default_value on the schema.`,
      });
    }

    if (schema.ttl_or_review_date < referenceDate) {
      diagnostics.push({
        code: 'DCE_EXPIRED_REVIEW_TTL',
        severity: 'warning',
        key: schema.key,
        domain: schema.owning_domain,
        layer: schema.layer,
        message: `Schema review date ${schema.ttl_or_review_date} is past ${referenceDate}.`,
        remediation: `Renew ttl_or_review_date or deprecate stale key.`,
      });
    }
  }

  // Build effective registry augmented with any legacy keys actually referenced by rules
  const usesLegacyKeys = rules.some((r) => !registry.has(r.key) && Boolean(LEGACY_COMPAT_SCHEMAS[r.key]));
  const evalRegistry = usesLegacyKeys
    ? new LayerRegistry([
        ...registry.all(),
        ...Object.values(LEGACY_COMPAT_SCHEMAS).filter((s) => !registry.has(s.key)),
      ])
    : registry;

  // 2. Rule-level static boundary & explanation-cost checks
  let crossDomainViolations = 0;
  let zeroHitStaleRules = 0;
  let regionalOverrideCount = 0;

  for (const rule of rules) {
    if (rule.scope.level === 'region' || rule.scope.level === 'country') {
      regionalOverrideCount++;
    }
    if ((rule.hits_30d ?? 1) === 0) {
      zeroHitStaleRules++;
      diagnostics.push({
        code: 'DCE_ZERO_HIT_STALE_RULE',
        severity: 'warning',
        key: rule.key,
        rule_id: rule.id,
        domain: rule.author_domain,
        message: `Rule "${rule.id}" recorded 0 runtime hits in 30d (candidate for cleanup/archival).`,
        remediation: `Verify traffic routing or transition unused override to Deprecated/Archived.`,
      });
    }

    const schema = resolveSchemaForLint(registry, rule.key);
    if (!schema) {
      diagnostics.push({
        code: 'DCE_UNREGISTERED_KEY',
        severity: 'error',
        key: rule.key,
        rule_id: rule.id,
        domain: rule.author_domain,
        message: `Rule "${rule.id}" writes unregistered key "${rule.key}" (bypassing 4-layer schema isolation).`,
        remediation: `Register "${rule.key}" in LayerRegistry with explicit layer, owning_domain, merge_strategy, and blast_radius.`,
      });
      continue;
    }

    // Missing owner / TTL
    if (!rule.owner || rule.owner.trim().length === 0) {
      diagnostics.push({
        code: 'DCE_MISSING_OWNER',
        severity: 'error',
        key: rule.key,
        rule_id: rule.id,
        domain: rule.author_domain,
        layer: schema.layer,
        message: `Rule "${rule.id}" has no explicit owner.`,
        remediation: `Assign a domain or regional owner handle to prevent ownerless config sprawl.`,
      });
    }

    if (!rule.ttl_or_review_date || !/^\d{4}-\d{2}-\d{2}$/.test(rule.ttl_or_review_date)) {
      diagnostics.push({
        code: 'DCE_MISSING_TTL',
        severity: 'error',
        key: rule.key,
        rule_id: rule.id,
        domain: rule.author_domain,
        layer: schema.layer,
        message: `Rule "${rule.id}" is missing a valid YYYY-MM-DD ttl_or_review_date.`,
        remediation: `Set ttl_or_review_date so temporary regional/campaign rules do not fossilize.`,
      });
    } else if (rule.ttl_or_review_date < referenceDate) {
      diagnostics.push({
        code: 'DCE_EXPIRED_RULE_TTL',
        severity: 'warning',
        key: rule.key,
        rule_id: rule.id,
        domain: rule.author_domain,
        layer: schema.layer,
        message: `Rule "${rule.id}" review TTL (${rule.ttl_or_review_date}) has expired.`,
        remediation: `Review rule necessity or promote/retire it.`,
      });
    }

    // Cross-domain unauthorized write ACL
    if (rule.author_domain !== schema.owning_domain) {
      crossDomainViolations++;
      diagnostics.push({
        code: 'DCE_CROSS_DOMAIN_WRITE',
        severity: 'error',
        key: rule.key,
        rule_id: rule.id,
        domain: rule.author_domain,
        layer: schema.layer,
        message: `Domain ACL violation: "${rule.author_domain}" attempted to modify "${rule.key}" owned by "${schema.owning_domain}".`,
        remediation: `Emit "${rule.author_domain}.*" context signals instead of writing into "${schema.owning_domain}" policies.`,
        triage_target: 'domain_model',
      });
    }

    // Type compatibility
    if (!isValueTypeCompatible(rule.value, schema.value_type)) {
      diagnostics.push({
        code: 'DCE_VALUE_TYPE_MISMATCH',
        severity: 'error',
        key: rule.key,
        rule_id: rule.id,
        domain: rule.author_domain,
        layer: schema.layer,
        message: `Rule "${rule.id}" provides value incompatible with schema value_type "${schema.value_type}".`,
        remediation: `Ensure rule value matches schema type "${schema.value_type}".`,
      });
    }

    // Locked-floor weakening attempt check
    if (
      schema.merge_strategy === 'locked_floor' &&
      typeof schema.floor_value === 'number' &&
      typeof rule.value === 'number' &&
      rule.value < schema.floor_value
    ) {
      diagnostics.push({
        code: 'DCE_LOCKED_FLOOR_VIOLATION',
        severity: 'error',
        key: rule.key,
        rule_id: rule.id,
        domain: rule.author_domain,
        layer: schema.layer,
        message: `Rule "${rule.id}" attempts to set "${rule.key}" to ${rule.value}, below locked_floor ${schema.floor_value}.`,
        remediation: `Keep value >= ${schema.floor_value}; safety/compliance floors cannot be weakened by regional or marketing overrides.`,
        triage_target: 'domain_model',
      });
    }

    // Statutory tax-inclusive display guardrail (JP Total Price Display Law / UK VAT / SG GST)
    if (
      (rule.key === 'trade.tax.display_mode' || rule.key === 'commerce.tax.display_mode') &&
      rule.scope.level === 'country' &&
      ['JP', 'UK', 'SG'].includes(rule.scope.value.toUpperCase()) &&
      rule.value === 'tax_exclusive'
    ) {
      const mkt = rule.scope.value.toUpperCase();
      diagnostics.push({
        code: 'DCE_STATUTORY_TAX_DISPLAY',
        severity: 'error',
        key: rule.key,
        rule_id: rule.id,
        domain: rule.author_domain,
        layer: schema.layer,
        message: `Statutory tax-inclusive display violation in ${mkt}: market law requires tax-inclusive total pricing (e.g. JP 税込 / UK VAT), cannot switch to "tax_exclusive".`,
        remediation: `Keep ${rule.key} set to "tax_inclusive" for ${mkt}.`,
        triage_target: 'domain_model',
      });
    }

    // COD KYC-free risk ceiling guardrail (both legacy IDR ceiling & 4-domain USD ceiling)
    if (
      rule.key === 'commerce.cod.max_order_idr' &&
      typeof rule.value === 'number' &&
      rule.value > 3000000
    ) {
      diagnostics.push({
        code: 'DCE_RISK_CEILING_EXCEEDED',
        severity: 'error',
        key: rule.key,
        rule_id: rule.id,
        domain: rule.author_domain,
        layer: schema.layer,
        message: `Risk ceiling violation on "${rule.id}": Cash-on-Delivery limit Rp ${rule.value.toLocaleString('en-US')} exceeds KYC-free ceiling (Rp 3,000,000).`,
        remediation: `Keep COD limit <= Rp 3,000,000 or enforce verified KYC tier (verification_floor >= 3).`,
        triage_target: 'domain_model',
      });
    }
    if (
      rule.key === 'trade.cod.max_order_usd' &&
      typeof rule.value === 'number' &&
      rule.value > 300
    ) {
      diagnostics.push({
        code: 'DCE_RISK_CEILING_EXCEEDED',
        severity: 'error',
        key: rule.key,
        rule_id: rule.id,
        domain: rule.author_domain,
        layer: schema.layer,
        message: `Risk ceiling violation on "${rule.id}": COD limit $${rule.value} exceeds KYC-free ceiling ($300).`,
        remediation: `Keep trade.cod.max_order_usd <= $150 (or <= $300 with elevated verification_floor >= 3).`,
        triage_target: 'domain_model',
      });
    }

    // Shadow-Transaction Engine check (especially Presentation / Orchestration)
    const hasExpr = containsShadowExpression(rule.value);
    if (
      hasExpr ||
      (schema.layer === 'presentation' &&
        (rule.cross_domain_refs?.some((d) =>
          ['trade', 'funds', 'commission', 'commerce'].includes(d),
        ) ||
          /(price_formula|settlement|refund_amount|entitlement_compute)/i.test(
            JSON.stringify(rule.value),
          )))
    ) {
      diagnostics.push({
        code: 'DCE_SHADOW_TRANSACTION',
        severity: 'error',
        key: rule.key,
        rule_id: rule.id,
        domain: rule.author_domain,
        layer: schema.layer,
        message: `Shadow-Transaction anti-pattern in "${rule.id}" (${schema.layer}): configuration attempts to compute pricing, entitlement, or conditional transaction math.`,
        remediation: `Remove expression/transaction math from ${schema.layer} config; move behavioral logic to a Plugin or Domain Model.`,
        triage_target: 'plugin',
      });
    }

    // Raw attribute re-interpretation check
    if (rule.raw_attribute_reads && rule.raw_attribute_reads.length > 0) {
      diagnostics.push({
        code: 'DCE_RAW_ATTRIBUTE_LEAK',
        severity: 'error',
        key: rule.key,
        rule_id: rule.id,
        domain: rule.author_domain,
        layer: schema.layer,
        message: `Rule "${rule.id}" inspects raw request attributes [${rule.raw_attribute_reads.join(', ')}] instead of consuming the unified RuntimeContext.`,
        remediation: `Resolve market/surface attributes once at the edge into RuntimeContext; remove raw header/IP predicates.`,
      });
    }

    // Explanation Cost Score
    const cost = computeExplanationCost(rule, schema);
    explanationCosts.push(cost);
    if (cost.status === 'fail') {
      diagnostics.push({
        code: 'DCE_EXPLANATION_COST_EXCEEDED',
        severity: 'error',
        key: rule.key,
        rule_id: rule.id,
        domain: rule.author_domain,
        layer: schema.layer,
        explanation_cost: cost.total_score,
        message: `Explanation Cost ${cost.total_score} exceeds threshold ${cost.threshold} on "${rule.id}" (depth=${cost.condition_depth_score}, crossDomain=${cost.cross_domain_score}, expr=${cost.expr_mutation_score}).`,
        remediation: `Configuration is masquerading as code. Refactor into a dedicated Plugin or Domain-Owned Service.`,
        triage_target: 'plugin',
      });
    } else if (cost.status === 'warn') {
      diagnostics.push({
        code: 'DCE_EXPLANATION_COST_ELEVATED',
        severity: 'warning',
        key: rule.key,
        rule_id: rule.id,
        domain: rule.author_domain,
        layer: schema.layer,
        explanation_cost: cost.total_score,
        message: `Explanation Cost ${cost.total_score} is elevated (>${EXPLANATION_COST_WARN}) on "${rule.id}".`,
        remediation: `Consider simplifying condition facets or extracting structural differences into a Protocol.`,
        triage_target: 'protocol',
      });
    }
  }

  // Raw rule check for COD > $150 paired with an attempted verification_floor < 2 (even before locked_floor clamp)
  const highCodRules = rules.filter(
    (r) => r.key === 'trade.cod.max_order_usd' && typeof r.value === 'number' && r.value > 150,
  );
  const weakFloorRules = rules.filter(
    (r) =>
      (r.key === 'funds.fraud.verification_floor' || r.key === 'commerce.fraud.verification_floor') &&
      typeof r.value === 'number' &&
      r.value < 2,
  );
  let couplingInvariantViolations = 0;
  const seenCoupling = new Set<string>();

  if (highCodRules.length > 0 && weakFloorRules.length > 0) {
    for (const codRule of highCodRules) {
      const matchingFloor = weakFloorRules.find(
        (fr) =>
          fr.scope.level === 'global' ||
          codRule.scope.level === 'global' ||
          (fr.scope.level === codRule.scope.level &&
            fr.scope.value.toUpperCase() === codRule.scope.value.toUpperCase()),
      );
      if (matchingFloor) {
        const dedup = `DCE_CLAWBACK_RISK_UNPROTECTED:cod:${codRule.scope.value}`;
        if (!seenCoupling.has(dedup)) {
          seenCoupling.add(dedup);
          couplingInvariantViolations++;
          diagnostics.push({
            code: 'DCE_CLAWBACK_RISK_UNPROTECTED',
            severity: 'error',
            key: codRule.key,
            rule_id: codRule.id,
            domain: 'trade',
            layer: 'business_policy',
            message: `Unprotected COD risk on "${codRule.id}": trade.cod.max_order_usd=$${codRule.value} (> $150) paired with "${matchingFloor.id}" setting verification_floor=${matchingFloor.value} (< 2).`,
            remediation: `Keep trade.cod.max_order_usd <= 150 or enforce funds.fraud.verification_floor >= 2.`,
            triage_target: 'domain_model',
          });
        }
      }
    }
  }

  // 3. Silent 200-OK Business Failure & 4-Domain Cross-Domain Coupling simulation across RuntimeContext matrix
  let silent200Risks = 0;
  let lockedFloorEnforcements = 0;
  const seenSilent200 = new Set<string>();

  const supports4DomainPipeline =
    evalRegistry.has('trade.checkout.currency') ||
    evalRegistry.has('marketing.promo.discount_pct') ||
    evalRegistry.has('funds.settlement.hold_days') ||
    evalRegistry.has('commission.base_formula');

  for (const ctx of contexts) {
    const snap = resolveAllForContext(evalRegistry, rules, ctx);
    const checkoutEnabled = Boolean(
      snap.by_key['trade.checkout.enabled']?.value ??
        snap.by_key['commerce.checkout.enabled']?.value ??
        true,
    );

    for (const cell of snap.cells) {
      if (cell.sourceProvenance.lock_reason) {
        lockedFloorEnforcements++;
      }

      const schema = evalRegistry.get(cell.key);
      if (!schema) continue;

      // Check required contract fields on Presentation (e.g. dropping 'price' while checkout is enabled!)
      if (
        schema.layer === 'presentation' &&
        schema.required_contract_fields &&
        schema.required_contract_fields.length > 0 &&
        checkoutEnabled &&
        Array.isArray(cell.value)
      ) {
        const present = new Set(cell.value);
        const missing = schema.required_contract_fields.filter(
          (req) => !present.has(req),
        );
        if (missing.length > 0 && !schema.fallback_behavior) {
          const dedup = `${cell.key}:${ctx.country}:${ctx.channel}:${missing.join(',')}`;
          if (!seenSilent200.has(dedup)) {
            seenSilent200.add(dedup);
            silent200Risks++;
            diagnostics.push({
              code: 'DCE_SILENT_200_CONTRACT_DROP',
              severity: 'error',
              key: cell.key,
              domain: schema.owning_domain,
              layer: schema.layer,
              message: `HTTP 200-OK Silent Failure in ${ctx.country}/${ctx.channel}: "${cell.key}" drops mandatory Trade contract field(s) [${missing.join(', ')}] while checkout is enabled and no fallback_behavior exists.`,
              remediation: `Restore [${missing.join(', ')}] in "${cell.key}" or declare a typed fallback contract in the Protocol.`,
              triage_target: 'protocol',
            });
          }
        }
      }

      // Check zero-supply allowed payment methods when checkout is enabled
      if (
        (cell.key === 'funds.payment.allowed_methods' ||
          cell.key === 'commerce.payment.allowed_methods') &&
        checkoutEnabled &&
        Array.isArray(cell.value) &&
        cell.value.length === 0
      ) {
        const dedup = `${cell.key}:${ctx.country}:${ctx.channel}:empty`;
        if (!seenSilent200.has(dedup)) {
          seenSilent200.add(dedup);
          silent200Risks++;
          diagnostics.push({
            code: 'DCE_SILENT_200_ZERO_SUPPLY',
            severity: 'error',
            key: cell.key,
            domain: schema.owning_domain,
            layer: schema.layer,
            message: `HTTP 200-OK Silent Failure in ${ctx.country}/${ctx.channel}: "${cell.key}" intersected down to 0 allowed payment methods while checkout is enabled.`,
            remediation: `Ensure at least one valid payment method survives restricted_intersect in ${ctx.country}/${ctx.channel}.`,
            triage_target: 'configuration',
          });
        }
      }

      // Check required orchestration pipeline ordering
      if (
        schema.layer === 'orchestration' &&
        schema.required_stages &&
        Array.isArray(cell.value)
      ) {
        const missingStages = schema.required_stages.filter(
          (st) => !cell.value.toString().includes(st),
        );
        const policyIdx = cell.value.indexOf('policy_eval');
        const fundsIdx = cell.value.indexOf('funds_authorize');
        const gateIdx = policyIdx !== -1 ? policyIdx : fundsIdx;
        const renderIdx = cell.value.indexOf('render');
        const badOrder = gateIdx !== -1 && renderIdx !== -1 && renderIdx < gateIdx;
        if (missingStages.length > 0 || badOrder) {
          const dedup = `${cell.key}:${ctx.country}:${ctx.channel}:orch`;
          if (!seenSilent200.has(dedup)) {
            seenSilent200.add(dedup);
            silent200Risks++;
            diagnostics.push({
              code: 'DCE_SILENT_200_ORCHESTRATION_BYPASS',
              severity: 'error',
              key: cell.key,
              domain: schema.owning_domain,
              layer: schema.layer,
              message: `Orchestration safety failure in ${ctx.country}/${ctx.channel}: "${cell.key}" ${missingStages.length > 0 ? `omits [${missingStages.join(', ')}]` : 'renders before policy/funds evaluation'}.`,
              remediation: `Preserve bounded stage sequence ending with render after policy/domain stages.`,
              triage_target: 'protocol',
            });
          }
        }
      }
    }

    // 4-Domain Pipeline Coupling Invariants
    if (supports4DomainPipeline) {
      const pipeline = evaluateDomainPipeline(evalRegistry, rules, ctx, orderGrossUsd);
      for (const issue of pipeline.issues) {
        const dedup = `${issue.code}:${ctx.country}:${ctx.channel}`;
        if (!seenCoupling.has(dedup)) {
          seenCoupling.add(dedup);
          couplingInvariantViolations++;
          diagnostics.push({
            code: issue.code,
            severity: issue.severity,
            key: issue.key,
            domain: issue.domains[0] ?? 'commission',
            layer: 'business_policy',
            message: issue.message,
            remediation: issue.remediation,
            triage_target: 'domain_model',
          });
        }
      }
    }
  }

  // 4. Shared-Core Promotion Detector (>= 3 markets duplicating override)
  const promotionCandidates = detectSharedCorePromotions(registry, rules);
  for (const cand of promotionCandidates) {
    diagnostics.push({
      code: 'DCE_SHARED_CORE_PROMOTION',
      severity: 'info',
      key: cand.key,
      domain: cand.owning_domain,
      layer: cand.layer,
      message: cand.rationale,
      remediation: `Run "dce promote --key ${cand.key}" to consolidate ${cand.matching_markets.length} regional overrides into global core.`,
      triage_target: 'configuration',
    });
  }

  const error_count = diagnostics.filter((d) => d.severity === 'error').length;
  const warning_count = diagnostics.filter((d) => d.severity === 'warning').length;
  const max_explanation_cost = explanationCosts.reduce(
    (max, item) => Math.max(max, item.total_score),
    0,
  );

  return {
    passed: error_count === 0,
    error_count,
    warning_count,
    diagnostics,
    explanation_costs: explanationCosts,
    promotion_candidates: promotionCandidates,
    scorecard: {
      total_schemas: registry.all().length,
      total_rules: rules.length,
      regional_override_count: regionalOverrideCount,
      zero_hit_stale_rules: zeroHitStaleRules,
      max_explanation_cost,
      shared_core_promotion_ready: promotionCandidates.length,
      silent_200_risks: silent200Risks,
      cross_domain_violations: crossDomainViolations,
      locked_floor_enforcements: lockedFloorEnforcements,
      coupling_invariant_violations: couplingInvariantViolations,
    },
  };
}
