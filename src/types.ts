export type ConfigLayer =
  | 'capability'
  | 'business_policy'
  | 'presentation'
  | 'orchestration';

export type DomainName =
  | 'trade'
  | 'marketing'
  | 'funds'
  | 'commission'
  | 'operations'
  | 'commerce'
  | 'search'
  | 'growth'
  | 'content';

export type MergeStrategy =
  | 'override'
  | 'additive_union'
  | 'restricted_intersect'
  | 'locked_floor';

export type BlastRadius =
  | 'money'
  | 'entitlement'
  | 'safety'
  | 'privacy'
  | 'high_traffic'
  | 'cosmetic';

export type RiskTier = 'low' | 'medium' | 'high' | 'critical';

export type CarrierType = 'parameter' | 'protocol_shape';

export type TriageTarget = 'configuration' | 'protocol' | 'plugin' | 'domain_model';

export type RegionCode = 'global' | 'na' | 'apac' | 'eu';

export type CountryCode = 'GLOBAL' | 'US' | 'UK' | 'JP' | 'ID' | 'SG';

export type ChannelCode = 'app' | 'web';

export type IndustryCode = 'retail' | 'digital_goods' | 'b2b';

export type UserStateCode = 'anonymous' | 'member' | 'vip';

export type CampaignStage = 'baseline' | 'flash_sale' | 'holiday';

export type ScopeLevel = 'default' | 'global' | 'region' | 'country' | 'channel';

export type ConfigValueType =
  | 'boolean'
  | 'string'
  | 'number'
  | 'string_array'
  | 'stage_list';

export type ConfigValue = boolean | string | number | string[];

export interface RuntimeContextInput {
  country: Exclude<CountryCode, 'GLOBAL'>;
  industry?: IndustryCode;
  channel: ChannelCode;
  user_state?: UserStateCode;
  campaign_stage?: CampaignStage;
}

export interface RuntimeContext {
  readonly region: Exclude<RegionCode, 'global'>;
  readonly country: Exclude<CountryCode, 'GLOBAL'>;
  readonly industry: IndustryCode;
  readonly channel: ChannelCode;
  readonly user_state: UserStateCode;
  readonly campaign_stage: CampaignStage;
  readonly context_hash: string;
}

export interface ConfigSchemaKey {
  key: string;
  owning_domain: DomainName;
  layer: ConfigLayer;
  merge_strategy: MergeStrategy;
  value_type: ConfigValueType;
  ttl_or_review_date: string;
  blast_radius: BlastRadius;
  risk_tier?: RiskTier;
  carrier_type: CarrierType;
  owner: string;
  default_value: ConfigValue;
  floor_value?: number;
  floor_items?: string[];
  required_contract_fields?: string[];
  required_stages?: string[];
  fallback_behavior?: string;
  allowed_values?: string[];
  description: string;
}

export interface RuleScope {
  level: Exclude<ScopeLevel, 'default'>;
  value: string;
}

export interface RuleFacets {
  industry?: IndustryCode;
  user_state?: UserStateCode;
  campaign_stage?: CampaignStage;
}

export interface ConfigRule {
  id: string;
  key: string;
  author_domain: DomainName;
  scope: RuleScope;
  facets?: RuleFacets;
  value: ConfigValue;
  owner: string;
  ttl_or_review_date: string;
  rationale: string;
  fallback_behavior?: string;
  condition_depth?: number;
  cross_domain_refs?: DomainName[];
  coupled_fields?: string[];
  external_state_deps?: string[];
  raw_attribute_reads?: string[];
  hits_30d?: number;
}

export type MergeAction =
  | 'seed'
  | 'override'
  | 'union'
  | 'intersect'
  | 'locked_clamp'
  | 'blocked_expansion'
  | 'unchanged';

export interface MergeTraceStep {
  scope_level: ScopeLevel;
  scope_label: string;
  input_value: ConfigValue;
  resulting_value: ConfigValue;
  action: MergeAction;
  note: string;
  blocked_items?: string[];
}

export interface ShadowedValue {
  scope_level: ScopeLevel;
  scope_label: string;
  value: ConfigValue;
  reason: string;
}

export interface SourceProvenance {
  winning_scope: ScopeLevel;
  winning_scope_label: string;
  merge_trace: MergeTraceStep[];
  shadowed_values: ShadowedValue[];
  lock_reason?: string;
  blocked_additions: string[];
  context_hash: string;
}

export interface ResolvedConfigCell {
  key: string;
  value: ConfigValue;
  layer: ConfigLayer;
  owning_domain: DomainName;
  merge_strategy: MergeStrategy;
  blast_radius: BlastRadius;
  risk_tier: RiskTier;
  effective_owner: string;
  ttl_or_review_date: string;
  sourceProvenance: SourceProvenance;
}

export interface DomainConsumerContract {
  domain: DomainName;
  context_hash: string;
  runtime_context: RuntimeContext;
  values: Record<string, ConfigValue>;
  metadata: Record<
    string,
    {
      layer: ConfigLayer;
      risk_tier: RiskTier;
      effective_owner: string;
      locked: boolean;
    }
  >;
}

export interface ExplanationCostBreakdown {
  rule_id: string;
  key: string;
  condition_depth_score: number;
  cross_domain_score: number;
  coupled_fields_score: number;
  expr_mutation_score: number;
  external_deps_score: number;
  total_score: number;
  threshold: number;
  status: 'pass' | 'warn' | 'fail';
}

export type DiagnosticSeverity = 'error' | 'warning' | 'info';

export interface LintDiagnostic {
  code: string;
  severity: DiagnosticSeverity;
  key: string;
  rule_id?: string;
  domain: DomainName;
  layer?: ConfigLayer;
  message: string;
  remediation: string;
  triage_target?: TriageTarget;
  explanation_cost?: number;
}

export interface PromotionCandidate {
  key: string;
  owning_domain: DomainName;
  layer: ConfigLayer;
  value: ConfigValue;
  matching_markets: string[];
  matching_rule_ids: string[];
  recommended_target_scope: 'global' | 'region';
  rationale: string;
}

export interface HealthScorecard {
  total_schemas: number;
  total_rules: number;
  regional_override_count: number;
  zero_hit_stale_rules: number;
  max_explanation_cost: number;
  shared_core_promotion_ready: number;
  silent_200_risks: number;
  cross_domain_violations: number;
  locked_floor_enforcements: number;
  coupling_invariant_violations?: number;
}

export interface LintReport {
  passed: boolean;
  error_count: number;
  warning_count: number;
  diagnostics: LintDiagnostic[];
  explanation_costs: ExplanationCostBreakdown[];
  promotion_candidates: PromotionCandidate[];
  scorecard: HealthScorecard;
}

export interface CellKeyDiff {
  key: string;
  layer: ConfigLayer;
  owning_domain: DomainName;
  blast_radius: BlastRadius;
  risk_tier: RiskTier;
  before: ConfigValue;
  after: ConfigValue;
  winning_scope_before: string;
  winning_scope_after: string;
  blocked_additions: string[];
  lock_reason?: string;
}

export interface MatrixCellDiff {
  context: RuntimeContext;
  changed: boolean;
  highest_risk_tier: RiskTier | 'none';
  blast_radius_tags: BlastRadius[];
  key_diffs: CellKeyDiff[];
  silent_200_errors: string[];
}

export interface BlastRadiusMatrixDiff {
  total_cells: number;
  changed_cells: number;
  critical_cells_touched: number;
  high_cells_touched: number;
  affected_markets: string[];
  affected_domains: DomainName[];
  silent_200_count: number;
  cells: MatrixCellDiff[];
}

export type ReleaseState =
  | 'Draft'
  | 'Validating'
  | 'PendingReview'
  | 'Scheduled'
  | 'Canary'
  | 'Active'
  | 'Deprecated'
  | 'Archived'
  | 'Rejected'
  | 'RolledBack';

export type ActorType = 'human' | 'agent';

export type ApproverRole = 'domain_owner' | 'regional_lead' | 'operator' | 'agent';

export interface ReleaseActor {
  id: string;
  type: ActorType;
  role: ApproverRole;
  domain?: DomainName;
  region?: RegionCode;
}

export interface CanaryMetrics {
  http_5xx_rate: number;
  silent_200_price_drops: number;
  attribution_drop_pct: number;
  entitlement_mismatches: number;
  canary_traffic_pct: number;
}

export interface ReleaseAuditEvent {
  timestamp: string;
  from: ReleaseState | null;
  to: ReleaseState;
  actor_id: string;
  actor_type: ActorType;
  actor_role: ApproverRole;
  note: string;
}

export interface ConfigSnapshot {
  snapshot_hash: string;
  label: string;
  created_at: string;
  rules: ConfigRule[];
}

export interface ReleaseRecord {
  release_id: string;
  title: string;
  state: ReleaseState;
  risk_tier: RiskTier;
  requires_two_person_approval: boolean;
  snapshot_hash: string;
  previous_active_snapshot_hash: string | null;
  rules: ConfigRule[];
  lint_report?: LintReport;
  blast_radius?: BlastRadiusMatrixDiff;
  approvals: {
    domain_owner?: { actor_id: string; domain?: DomainName; at: string };
    regional_lead?: { actor_id: string; region?: RegionCode; at: string };
  };
  canary_metrics?: CanaryMetrics;
  rollback_mttr_ms?: number;
  rejection_reason?: string;
  audit_trail: ReleaseAuditEvent[];
}

export interface OfrepEvaluationResult {
  key: string;
  value: ConfigValue;
  reason: 'TARGETING_MATCH' | 'DEFAULT' | 'STATIC' | 'DISABLED' | 'ERROR';
  variant: string;
  metadata: {
    layer: ConfigLayer;
    owning_domain: DomainName;
    merge_strategy: MergeStrategy;
    blast_radius: BlastRadius;
    risk_tier: RiskTier;
    effective_owner: string;
    context_hash: string;
    winning_scope: ScopeLevel;
    lock_reason?: string;
  };
}

export interface OfrepBulkBundle {
  spec: 'ofrep-v1';
  snapshot_hash: string;
  context_hash: string;
  flags: OfrepEvaluationResult[];
}

export type TaxDisplayMode = 'tax_inclusive' | 'tax_exclusive';
export type FulfillmentStateMachine = 'online_preauth' | 'cod_delivery_confirm';
export type SubsidySplit = 'platform_100' | 'merchant_50_50' | 'merchant_100';
export type CommissionBaseFormula = 'net_after_promo_and_tax' | 'gross_pre_promo';
export type PayoutTrigger = 'delivery_confirmed' | 'order_placed';

export type CrossDomainInvariantCode =
  | 'DCE_MARGIN_DOUBLE_BLEED'
  | 'DCE_PAYOUT_BEFORE_SETTLEMENT'
  | 'DCE_CLAWBACK_RISK_UNPROTECTED';

export interface TradeQuoteContract {
  readonly contract_type: 'TradeQuoteContract';
  readonly context_hash: string;
  readonly currency: string;
  readonly tax_mode: TaxDisplayMode;
  readonly tax_rate_bps: number;
  readonly fulfillment_state_machine: FulfillmentStateMachine;
  readonly refund_auto_approve_window_hours: number;
  readonly cod_max_order_usd: number;
  readonly bnpl_enabled: boolean;
  readonly gross_list_cents: number;
  readonly tax_cents: number;
  readonly customer_tax_basis_cents: number;
  readonly customer_list_payable_cents: number;
  readonly product_card_fields: readonly string[];
  readonly checkout_stages: readonly string[];
  readonly disclosures: readonly string[];
  readonly date_format: string;
}

export interface MarketingPromoContract {
  readonly contract_type: 'MarketingPromoContract';
  readonly context_hash: string;
  readonly promo_enabled: boolean;
  readonly discount_pct: number;
  readonly stacking_allowed: boolean;
  readonly funding_split: SubsidySplit;
  readonly campaign_variant: string;
  readonly customer_discount_cents: number;
  readonly platform_subsidy_cents: number;
  readonly merchant_subsidy_cents: number;
  readonly customer_payable_cents: number;
}

export interface FundsSettlementContract {
  readonly contract_type: 'FundsSettlementContract';
  readonly context_hash: string;
  readonly allowed_methods: readonly string[];
  readonly selected_method: string;
  readonly verification_floor: number;
  readonly verification_locked: boolean;
  readonly payment_fee_bps: number;
  readonly processing_fee_cents: number;
  readonly settlement_hold_days: number;
  readonly tax_remittance_cents: number;
  readonly net_settled_cash_cents: number;
}

export interface CommissionPayoutContract {
  readonly contract_type: 'CommissionPayoutContract';
  readonly context_hash: string;
  readonly affiliate_enabled: boolean;
  readonly base_formula: CommissionBaseFormula;
  readonly commission_basis_cents: number;
  readonly affiliate_rate_bps: number;
  readonly creator_commission_cents: number;
  readonly payout_hold_days: number;
  readonly payout_trigger: PayoutTrigger;
  readonly clawback_on_refund: boolean;
  readonly platform_net_margin_cents: number;
  readonly platform_net_margin_pct: number;
}

export interface CrossDomainInvariantIssue {
  readonly code: CrossDomainInvariantCode;
  readonly severity: 'error' | 'warning';
  readonly domains: readonly DomainName[];
  readonly key: string;
  readonly message: string;
  readonly remediation: string;
}

export interface DomainPipelineResult {
  readonly runtime_context: RuntimeContext;
  readonly order_gross_usd: number;
  readonly trade: TradeQuoteContract;
  readonly marketing: MarketingPromoContract;
  readonly funds: FundsSettlementContract;
  readonly commission: CommissionPayoutContract;
  readonly issues: readonly CrossDomainInvariantIssue[];
  readonly healthy: boolean;
}
