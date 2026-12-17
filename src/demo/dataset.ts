import { LayerRegistry } from '../layers/registry.ts';
import type { ConfigRule, ConfigSchemaKey } from '../types.ts';

export const DEMO_SEED = 20261214;

export const DEMO_SCHEMAS: readonly ConfigSchemaKey[] = [
  // 1. CAPABILITY LAYER
  {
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
    description: 'Master capability switch for commercial checkout execution.',
  },
  {
    key: 'commerce.bnpl.enabled',
    owning_domain: 'commerce',
    layer: 'capability',
    merge_strategy: 'override',
    value_type: 'boolean',
    ttl_or_review_date: '2027-03-31',
    blast_radius: 'money',
    carrier_type: 'parameter',
    owner: 'commerce-payments-lead',
    default_value: false,
    description: 'Buy-now-pay-later installment capability per market/industry.',
  },
  {
    key: 'search.semantic_rerank.enabled',
    owning_domain: 'search',
    layer: 'capability',
    merge_strategy: 'override',
    value_type: 'boolean',
    ttl_or_review_date: '2027-04-30',
    blast_radius: 'high_traffic',
    carrier_type: 'parameter',
    owner: 'search-ranking-lead',
    default_value: true,
    description: 'Enables neural semantic reranking after lexical recall.',
  },
  {
    key: 'growth.referral_widget.enabled',
    owning_domain: 'growth',
    layer: 'capability',
    merge_strategy: 'override',
    value_type: 'boolean',
    ttl_or_review_date: '2027-02-28',
    blast_radius: 'entitlement',
    carrier_type: 'parameter',
    owner: 'growth-acquisition-lead',
    default_value: true,
    description: 'Controls referral reward entry eligibility in post-purchase surface.',
  },
  {
    key: 'content.ugc_reviews.enabled',
    owning_domain: 'content',
    layer: 'capability',
    merge_strategy: 'override',
    value_type: 'boolean',
    ttl_or_review_date: '2027-06-30',
    blast_radius: 'safety',
    carrier_type: 'parameter',
    owner: 'content-trust-lead',
    default_value: true,
    description: 'Enables moderated user-generated product reviews.',
  },

  // 2. BUSINESS POLICY LAYER
  {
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
    description: 'Settlement and customer-facing checkout currency.',
  },
  {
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
    description:
      'Allowlist of payment rails; child markets can narrow via restricted_intersect without expanding parent constraints.',
  },
  {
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
    description: 'Whether catalog prices render VAT/GST inclusive or tax-exclusive.',
  },
  {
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
    description: 'Minimum mandatory 3DS/KYC verification level (cannot be weakened below floor=2).',
  },
  {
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
    description: 'Maximum Cash-on-Delivery order ceiling in IDR without verified KYC.',
  },
  {
    key: 'commerce.refund.auto_approve_window_hours',
    owning_domain: 'commerce',
    layer: 'business_policy',
    merge_strategy: 'override',
    value_type: 'number',
    ttl_or_review_date: '2027-03-31',
    blast_radius: 'money',
    carrier_type: 'parameter',
    owner: 'commerce-settlement-lead',
    default_value: 12,
    description: 'Self-service instant refund threshold window in hours.',
  },
  {
    key: 'operations.compliance.disclosures',
    owning_domain: 'operations',
    layer: 'business_policy',
    merge_strategy: 'additive_union',
    value_type: 'string_array',
    ttl_or_review_date: '2027-12-31',
    blast_radius: 'privacy',
    carrier_type: 'parameter',
    owner: 'ops-legal-counsel',
    default_value: ['terms_of_service', 'privacy_notice'],
    description: 'Mandatory legal and privacy notices accumulated along market + channel hierarchy.',
  },
  {
    key: 'search.ranking.min_stock_threshold',
    owning_domain: 'search',
    layer: 'business_policy',
    merge_strategy: 'override',
    value_type: 'number',
    ttl_or_review_date: '2027-06-30',
    blast_radius: 'high_traffic',
    carrier_type: 'parameter',
    owner: 'search-ranking-lead',
    default_value: 3,
    description: 'Minimum available inventory units required for top organic placement.',
  },
  {
    key: 'growth.campaign.banner_variant',
    owning_domain: 'growth',
    layer: 'business_policy',
    merge_strategy: 'override',
    value_type: 'string',
    ttl_or_review_date: '2027-01-31',
    blast_radius: 'entitlement',
    carrier_type: 'parameter',
    owner: 'growth-lifecycle-lead',
    default_value: 'evergreen_standard',
    description: 'Growth campaign banner context input consumed by Presentation without altering prices.',
  },

  // 3. PRESENTATION LAYER
  {
    key: 'presentation.product_card.fields',
    owning_domain: 'commerce',
    layer: 'presentation',
    merge_strategy: 'override',
    value_type: 'string_array',
    required_contract_fields: ['title', 'price', 'currency'],
    ttl_or_review_date: '2027-06-30',
    blast_radius: 'money',
    carrier_type: 'protocol_shape',
    owner: 'commerce-surface-lead',
    default_value: ['title', 'price', 'currency', 'rating', 'tax_label'],
    description: 'Visible fields in product card protocol; must preserve title, price, and currency when checkout is active.',
  },
  {
    key: 'presentation.locale.date_format',
    owning_domain: 'content',
    layer: 'presentation',
    merge_strategy: 'override',
    value_type: 'string',
    ttl_or_review_date: '2027-12-31',
    blast_radius: 'cosmetic',
    carrier_type: 'parameter',
    owner: 'content-l10n-lead',
    default_value: 'YYYY-MM-DD',
    description: 'Low-blast-radius display date format for editorial timestamps.',
  },

  // 4. ORCHESTRATION LAYER
  {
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
    description: 'Bounded DAG execution order across isolated domains (never contains mutations or loops).',
  },
];

export function createDemoRegistry(): LayerRegistry {
  return new LayerRegistry(DEMO_SCHEMAS);
}

export const DEMO_BASELINE_RULES: readonly ConfigRule[] = [
  // Global seeds
  {
    id: 'rule-global-payment-pool',
    key: 'commerce.payment.allowed_methods',
    author_domain: 'commerce',
    scope: { level: 'global', value: 'global' },
    value: ['card', 'apple_pay', 'google_pay', 'paypal', 'cod', 'konbini', 'paynow', 'sepa'],
    owner: 'commerce-payments-lead',
    ttl_or_review_date: '2027-06-30',
    rationale: 'Global supported settlement rails pool before regional narrowing.',
    hits_30d: 184200,
  },
  {
    id: 'rule-global-fraud-floor',
    key: 'commerce.fraud.verification_floor',
    author_domain: 'commerce',
    scope: { level: 'global', value: 'global' },
    value: 2,
    owner: 'commerce-risk-lead',
    ttl_or_review_date: '2027-12-31',
    rationale: 'Global anti-fraud compliance baseline floor.',
    hits_30d: 184200,
  },
  {
    id: 'rule-global-disclosures',
    key: 'operations.compliance.disclosures',
    author_domain: 'operations',
    scope: { level: 'global', value: 'global' },
    value: ['terms_of_service', 'privacy_notice'],
    owner: 'ops-legal-counsel',
    ttl_or_review_date: '2027-12-31',
    rationale: 'Mandatory global privacy and terms notices.',
    hits_30d: 184200,
  },

  // Region rules
  {
    id: 'rule-eu-payments',
    key: 'commerce.payment.allowed_methods',
    author_domain: 'commerce',
    scope: { level: 'region', value: 'eu' },
    value: ['card', 'apple_pay', 'sepa', 'paypal'],
    owner: 'eu-payments-lead',
    ttl_or_review_date: '2027-06-30',
    rationale: 'EU narrows global rails to PSD2-compliant methods.',
    hits_30d: 42100,
  },
  {
    id: 'rule-eu-disclosures',
    key: 'operations.compliance.disclosures',
    author_domain: 'operations',
    scope: { level: 'region', value: 'eu' },
    value: ['gdpr_right_to_erasure'],
    owner: 'eu-legal-lead',
    ttl_or_review_date: '2027-12-31',
    rationale: 'Add GDPR statutory disclosure across EU markets.',
    hits_30d: 42100,
  },
  {
    id: 'rule-apac-bnpl',
    key: 'commerce.bnpl.enabled',
    author_domain: 'commerce',
    scope: { level: 'region', value: 'apac' },
    value: true,
    owner: 'apac-commerce-lead',
    ttl_or_review_date: '2027-03-31',
    rationale: 'Enable installment checkout across APAC retail markets.',
    hits_30d: 68400,
  },

  // Country rules: US
  {
    id: 'rule-us-currency',
    key: 'commerce.checkout.currency',
    author_domain: 'commerce',
    scope: { level: 'country', value: 'US' },
    value: 'USD',
    owner: 'us-commerce-lead',
    ttl_or_review_date: '2027-12-31',
    rationale: 'US domestic USD settlement.',
    hits_30d: 71200,
  },
  {
    id: 'rule-us-payments',
    key: 'commerce.payment.allowed_methods',
    author_domain: 'commerce',
    scope: { level: 'country', value: 'US' },
    value: ['card', 'apple_pay', 'google_pay', 'paypal'],
    owner: 'us-commerce-lead',
    ttl_or_review_date: '2027-06-30',
    rationale: 'Subtract COD, Konbini, and SEPA in US checkout.',
    hits_30d: 71200,
  },
  {
    id: 'rule-us-bnpl',
    key: 'commerce.bnpl.enabled',
    author_domain: 'commerce',
    scope: { level: 'country', value: 'US' },
    value: true,
    owner: 'us-commerce-lead',
    ttl_or_review_date: '2027-03-31',
    rationale: 'Enable US BNPL provider.',
    hits_30d: 71200,
  },

  // Country rules: UK (explicitly subtracts SEPA from EU parent allowlist)
  {
    id: 'rule-uk-currency',
    key: 'commerce.checkout.currency',
    author_domain: 'commerce',
    scope: { level: 'country', value: 'UK' },
    value: 'GBP',
    owner: 'uk-commerce-lead',
    ttl_or_review_date: '2027-12-31',
    rationale: 'UK GBP settlement.',
    hits_30d: 42100,
  },
  {
    id: 'rule-uk-tax',
    key: 'commerce.tax.display_mode',
    author_domain: 'commerce',
    scope: { level: 'country', value: 'UK' },
    value: 'vat_inclusive',
    owner: 'uk-tax-lead',
    ttl_or_review_date: '2027-12-31',
    rationale: 'UK consumer law requires VAT-inclusive catalog pricing.',
    hits_30d: 42100,
  },
  {
    id: 'rule-uk-payments-subtract-sepa',
    key: 'commerce.payment.allowed_methods',
    author_domain: 'commerce',
    scope: { level: 'country', value: 'UK' },
    value: ['card', 'apple_pay', 'paypal'],
    owner: 'uk-payments-lead',
    ttl_or_review_date: '2027-06-30',
    rationale: 'Solves Shopify child-cannot-subtract gap: UK subtracts SEPA from EU parent rails.',
    hits_30d: 42100,
  },
  {
    id: 'rule-uk-disclosures',
    key: 'operations.compliance.disclosures',
    author_domain: 'operations',
    scope: { level: 'country', value: 'UK' },
    value: ['uk_consumer_rights_2015'],
    owner: 'uk-legal-lead',
    ttl_or_review_date: '2027-12-31',
    rationale: 'Add UK Consumer Rights Act 2015 disclosure.',
    hits_30d: 42100,
  },

  // Country rules: JP
  {
    id: 'rule-jp-currency',
    key: 'commerce.checkout.currency',
    author_domain: 'commerce',
    scope: { level: 'country', value: 'JP' },
    value: 'JPY',
    owner: 'jp-commerce-lead',
    ttl_or_review_date: '2027-12-31',
    rationale: 'Japan JPY zero-decimal currency.',
    hits_30d: 31500,
  },
  {
    id: 'rule-jp-tax',
    key: 'commerce.tax.display_mode',
    author_domain: 'commerce',
    scope: { level: 'country', value: 'JP' },
    value: 'vat_inclusive',
    owner: 'jp-tax-lead',
    ttl_or_review_date: '2027-12-31',
    rationale: 'Japan total-price (consumption tax inclusive) display law.',
    hits_30d: 31500,
  },
  {
    id: 'rule-jp-payments',
    key: 'commerce.payment.allowed_methods',
    author_domain: 'commerce',
    scope: { level: 'country', value: 'JP' },
    value: ['card', 'apple_pay', 'konbini'],
    owner: 'jp-payments-lead',
    ttl_or_review_date: '2027-06-30',
    rationale: 'JP narrows global pool to credit cards, Apple Pay, and Konbini.',
    hits_30d: 31500,
  },
  {
    id: 'rule-jp-fraud-floor-raise',
    key: 'commerce.fraud.verification_floor',
    author_domain: 'commerce',
    scope: { level: 'country', value: 'JP' },
    value: 3,
    owner: 'jp-risk-lead',
    ttl_or_review_date: '2027-12-31',
    rationale: 'Japan EMV 3DS 2.0 mandate strengthens fraud floor from 2 to 3.',
    hits_30d: 31500,
  },
  {
    id: 'rule-jp-disclosures',
    key: 'operations.compliance.disclosures',
    author_domain: 'operations',
    scope: { level: 'country', value: 'JP' },
    value: ['tokushoho_notice'],
    owner: 'jp-legal-lead',
    ttl_or_review_date: '2027-12-31',
    rationale: 'Japan Specified Commercial Transactions Act notice.',
    hits_30d: 31500,
  },
  {
    id: 'rule-jp-date-format',
    key: 'presentation.locale.date_format',
    author_domain: 'content',
    scope: { level: 'country', value: 'JP' },
    value: 'YYYY年MM月DD日',
    owner: 'jp-l10n-lead',
    ttl_or_review_date: '2027-12-31',
    rationale: 'Localized Japanese date formatting.',
    hits_30d: 31500,
  },

  // Country rules: ID
  {
    id: 'rule-id-currency',
    key: 'commerce.checkout.currency',
    author_domain: 'commerce',
    scope: { level: 'country', value: 'ID' },
    value: 'IDR',
    owner: 'id-commerce-lead',
    ttl_or_review_date: '2027-12-31',
    rationale: 'Indonesia IDR settlement.',
    hits_30d: 19800,
  },
  {
    id: 'rule-id-payments',
    key: 'commerce.payment.allowed_methods',
    author_domain: 'commerce',
    scope: { level: 'country', value: 'ID' },
    value: ['card', 'google_pay', 'cod'],
    owner: 'id-payments-lead',
    ttl_or_review_date: '2027-06-30',
    rationale: 'Indonesia allows card, Google Pay, and Cash-on-Delivery for retail.',
    hits_30d: 19800,
  },
  {
    id: 'rule-id-digital-no-cod',
    key: 'commerce.payment.allowed_methods',
    author_domain: 'commerce',
    scope: { level: 'country', value: 'ID' },
    facets: { industry: 'digital_goods' },
    value: ['card', 'google_pay'],
    owner: 'id-payments-lead',
    ttl_or_review_date: '2027-06-30',
    rationale: 'Digital goods in Indonesia subtract COD via restricted_intersect.',
    hits_30d: 4400,
  },
  {
    id: 'rule-id-cod-ceiling',
    key: 'commerce.cod.max_order_idr',
    author_domain: 'commerce',
    scope: { level: 'country', value: 'ID' },
    value: 1500000,
    owner: 'id-risk-lead',
    ttl_or_review_date: '2027-12-31',
    rationale: 'Indonesia Cash-on-Delivery ceiling Rp 1,500,000 without KYC.',
    hits_30d: 19800,
  },
  {
    id: 'rule-id-disclosures',
    key: 'operations.compliance.disclosures',
    author_domain: 'operations',
    scope: { level: 'country', value: 'ID' },
    value: ['kominfo_pse_notice'],
    owner: 'id-legal-lead',
    ttl_or_review_date: '2027-12-31',
    rationale: 'Kominfo electronic system operator disclosure.',
    hits_30d: 19800,
  },

  // Country rules: SG
  {
    id: 'rule-sg-currency',
    key: 'commerce.checkout.currency',
    author_domain: 'commerce',
    scope: { level: 'country', value: 'SG' },
    value: 'SGD',
    owner: 'sg-commerce-lead',
    ttl_or_review_date: '2027-12-31',
    rationale: 'Singapore SGD settlement.',
    hits_30d: 19600,
  },
  {
    id: 'rule-sg-tax',
    key: 'commerce.tax.display_mode',
    author_domain: 'commerce',
    scope: { level: 'country', value: 'SG' },
    value: 'vat_inclusive',
    owner: 'sg-tax-lead',
    ttl_or_review_date: '2027-12-31',
    rationale: 'Singapore GST-inclusive pricing.',
    hits_30d: 19600,
  },
  {
    id: 'rule-sg-payments',
    key: 'commerce.payment.allowed_methods',
    author_domain: 'commerce',
    scope: { level: 'country', value: 'SG' },
    value: ['card', 'apple_pay', 'google_pay', 'paynow', 'paypal'],
    owner: 'sg-payments-lead',
    ttl_or_review_date: '2027-06-30',
    rationale: 'Singapore cashless rails including PayNow QR.',
    hits_30d: 19600,
  },
  {
    id: 'rule-sg-disclosures',
    key: 'operations.compliance.disclosures',
    author_domain: 'operations',
    scope: { level: 'country', value: 'SG' },
    value: ['pdpa_consent_notice'],
    owner: 'sg-legal-lead',
    ttl_or_review_date: '2027-12-31',
    rationale: 'Singapore PDPA disclosure.',
    hits_30d: 19600,
  },

  // Shared-Core Promotion Candidate (>= 3 markets duplicating identical override = 24)
  {
    id: 'rule-us-refund-window-24',
    key: 'commerce.refund.auto_approve_window_hours',
    author_domain: 'commerce',
    scope: { level: 'country', value: 'US' },
    value: 24,
    owner: 'us-commerce-lead',
    ttl_or_review_date: '2027-03-31',
    rationale: 'US raised instant refund window to 24h.',
    hits_30d: 12000,
  },
  {
    id: 'rule-uk-refund-window-24',
    key: 'commerce.refund.auto_approve_window_hours',
    author_domain: 'commerce',
    scope: { level: 'country', value: 'UK' },
    value: 24,
    owner: 'uk-commerce-lead',
    ttl_or_review_date: '2027-03-31',
    rationale: 'UK copied 24h instant refund window.',
    hits_30d: 9400,
  },
  {
    id: 'rule-sg-refund-window-24',
    key: 'commerce.refund.auto_approve_window_hours',
    author_domain: 'commerce',
    scope: { level: 'country', value: 'SG' },
    value: 24,
    owner: 'sg-commerce-lead',
    ttl_or_review_date: '2027-03-31',
    rationale: 'SG independently configured identical 24h refund window.',
    hits_30d: 5100,
  },

  // Channel overrides
  {
    id: 'rule-app-disclosures',
    key: 'operations.compliance.disclosures',
    author_domain: 'operations',
    scope: { level: 'channel', value: 'app' },
    value: ['app_tracking_transparency'],
    owner: 'mobile-privacy-lead',
    ttl_or_review_date: '2027-12-31',
    rationale: 'Mobile App Store requires ATT privacy disclosure.',
    hits_30d: 95200,
  },
  {
    id: 'rule-app-product-card',
    key: 'presentation.product_card.fields',
    author_domain: 'commerce',
    scope: { level: 'channel', value: 'app' },
    value: ['title', 'price', 'currency', 'rating'],
    owner: 'commerce-surface-lead',
    ttl_or_review_date: '2027-06-30',
    rationale: 'Compact mobile product card preserving mandatory price + currency contract.',
    hits_30d: 95200,
  },
  {
    id: 'rule-web-product-card',
    key: 'presentation.product_card.fields',
    author_domain: 'commerce',
    scope: { level: 'channel', value: 'web' },
    value: ['title', 'price', 'currency', 'rating', 'seller_badge', 'tax_label'],
    owner: 'commerce-surface-lead',
    ttl_or_review_date: '2027-06-30',
    rationale: 'Desktop web product card with tax label and seller badge.',
    hits_30d: 89000,
  },
  {
    id: 'rule-app-orchestration',
    key: 'orchestration.checkout.stages',
    author_domain: 'operations',
    scope: { level: 'channel', value: 'app' },
    value: [
      'resolve_context',
      'policy_eval',
      'biometric_gate',
      'inventory_reserve',
      'protocol_shape',
      'render',
    ],
    owner: 'ops-platform-architect',
    ttl_or_review_date: '2027-06-30',
    rationale: 'Mobile checkout injects bounded biometric_gate stage after policy_eval.',
    hits_30d: 95200,
  },

  // Customer tier & Black Friday promo overrides
  {
    id: 'rule-vip-refund-window',
    key: 'commerce.refund.auto_approve_window_hours',
    author_domain: 'commerce',
    scope: { level: 'global', value: 'global' },
    facets: { user_state: 'vip' },
    value: 72,
    owner: 'commerce-settlement-lead',
    ttl_or_review_date: '2027-12-31',
    rationale: 'VIP customers receive a 72-hour instant refund window.',
    hits_30d: 14200,
  },
  {
    id: 'rule-vip-banner',
    key: 'growth.campaign.banner_variant',
    author_domain: 'growth',
    scope: { level: 'global', value: 'global' },
    facets: { user_state: 'vip' },
    value: 'vip_priority',
    owner: 'growth-lifecycle-lead',
    ttl_or_review_date: '2027-12-31',
    rationale: 'VIP priority checkout badge.',
    hits_30d: 14200,
  },
  {
    id: 'rule-flash-sale-banner',
    key: 'growth.campaign.banner_variant',
    author_domain: 'growth',
    scope: { level: 'global', value: 'global' },
    facets: { campaign_stage: 'flash_sale' },
    value: 'black_friday_promo',
    owner: 'growth-lifecycle-lead',
    ttl_or_review_date: '2027-12-31',
    rationale: 'Black Friday promo override banner.',
    hits_30d: 22800,
  },
  {
    id: 'rule-vip-flash-sale-banner',
    key: 'growth.campaign.banner_variant',
    author_domain: 'growth',
    scope: { level: 'global', value: 'global' },
    facets: { user_state: 'vip', campaign_stage: 'flash_sale' },
    value: 'black_friday_promo',
    owner: 'growth-lifecycle-lead',
    ttl_or_review_date: '2027-12-31',
    rationale: 'Black Friday promo banner takes priority for VIP shoppers during flash sale.',
    hits_30d: 9400,
  },
  {
    id: 'rule-flash-sale-bnpl',
    key: 'commerce.bnpl.enabled',
    author_domain: 'commerce',
    scope: { level: 'global', value: 'global' },
    facets: { campaign_stage: 'flash_sale' },
    value: true,
    owner: 'commerce-payments-lead',
    ttl_or_review_date: '2027-12-31',
    rationale: 'Enable 0% BNPL installments during Black Friday promo.',
    hits_30d: 22800,
  },
];

export type DemoScenarioId =
  | 'baseline'
  | 'uk_payment_narrowing'
  | 'uk_bnpl_rollout'
  | 'silent_200'
  | 'shadow_tx'
  | 'cross_domain';

export interface DemoScenario {
  id: DemoScenarioId;
  title: string;
  description: string;
  rules: ConfigRule[];
}

export function getDemoScenario(id: DemoScenarioId): DemoScenario {
  const base = structuredClone(DEMO_BASELINE_RULES) as ConfigRule[];

  switch (id) {
    case 'baseline':
      return {
        id: 'baseline',
        title: 'Governed Multi-Market Baseline (Seed 20261214)',
        description:
          'Clean 4-layer configuration across US/UK/JP/ID/SG with restricted_intersect payment narrowing, locked_floor safety bounds, and 2 shared-core promotion candidates.',
        rules: base,
      };

    case 'uk_bnpl_rollout':
      return {
        id: 'uk_bnpl_rollout',
        title: 'UK BNPL Rollout + Refund Core Promotion (Valid Critical Release)',
        description:
          'Enables BNPL capability in UK retail and promotes 24h refund window to global core; passes static boundary lint and requires 2-person approval.',
        rules: [
          ...base.filter(
            (r) =>
              ![
                'rule-us-refund-window-24',
                'rule-uk-refund-window-24',
                'rule-sg-refund-window-24',
              ].includes(r.id),
          ),
          {
            id: 'rule-uk-bnpl-enable',
            key: 'commerce.bnpl.enabled',
            author_domain: 'commerce',
            scope: { level: 'country', value: 'UK' },
            facets: { industry: 'retail' },
            value: true,
            owner: 'uk-commerce-lead',
            ttl_or_review_date: '2027-06-30',
            rationale: 'Launch UK BNPL capability under FCA compliance.',
            hits_30d: 1200,
          },
          {
            id: 'promoted-global-refund-window-24',
            key: 'commerce.refund.auto_approve_window_hours',
            author_domain: 'commerce',
            scope: { level: 'global', value: 'global' },
            value: 24,
            owner: 'commerce-settlement-lead',
            ttl_or_review_date: '2027-06-30',
            rationale: 'Promoted 24h instant refund window after 3 markets stabilized.',
            hits_30d: 26500,
          },
        ],
      };

    case 'uk_payment_narrowing':
      return {
        id: 'uk_payment_narrowing',
        title: 'Merge Guardrails: Intersect Expansion & Floor Clamp',
        description:
          'UK Web tries to add unauthorized "crypto_voucher" via restricted_intersect (blocked!) and ID Flash Sale attempts to lower fraud verification floor to 1 (clamped to floor=2).',
        rules: [
          ...base.filter((r) => r.id !== 'rule-uk-payments-subtract-sepa'),
          {
            id: 'rule-uk-payments-expansion-attempt',
            key: 'commerce.payment.allowed_methods',
            author_domain: 'commerce',
            scope: { level: 'country', value: 'UK' },
            value: ['card', 'apple_pay', 'crypto_voucher'],
            owner: 'uk-payments-lead',
            ttl_or_review_date: '2027-06-30',
            rationale:
              'UK drops PayPal/SEPA cleanly, but attempted "crypto_voucher" expansion is blocked by EU parent restricted_intersect.',
            hits_30d: 120,
          },
          {
            id: 'rule-id-fraud-downgrade-attempt',
            key: 'commerce.fraud.verification_floor',
            author_domain: 'commerce',
            scope: { level: 'country', value: 'ID' },
            facets: { campaign_stage: 'flash_sale' },
            value: 1,
            owner: 'id-growth-ops',
            ttl_or_review_date: '2027-01-15',
            rationale: 'Flash sale experiment tried lowering 3DS verification floor to 1.',
            hits_30d: 85,
          },
        ],
      };

    case 'silent_200':
      return {
        id: 'silent_200',
        title: 'Silent 200-OK Business Failure (Missing Price Field)',
        description:
          'A Web presentation override drops "price" and "currency" from product cards without a protocol fallback. Services still return HTTP 200 OK while prices silently disappear across US/UK/JP/ID/SG Web.',
        rules: [
          ...base.filter((r) => r.id !== 'rule-web-product-card'),
          {
            id: 'rule-web-card-broken-no-price',
            key: 'presentation.product_card.fields',
            author_domain: 'commerce',
            scope: { level: 'channel', value: 'web' },
            value: ['title', 'rating', 'seller_badge'],
            owner: 'web-merchandiser',
            ttl_or_review_date: '2027-06-30',
            rationale: 'Minimalist web card experiment accidentally dropped mandatory price and currency.',
            hits_30d: 45,
          },
        ],
      };

    case 'shadow_tx':
      return {
        id: 'shadow_tx',
        title: 'Shadow-Transaction Engine Injection (Explanation Cost > 20)',
        description:
          'Injects a multi-domain conditional pricing formula inside Presentation config, spiking Explanation Cost and triggering Boundary Linter rejection.',
        rules: [
          ...base,
          {
            id: 'rule-shadow-tx-promo-formula',
            key: 'presentation.product_card.fields',
            author_domain: 'commerce',
            scope: { level: 'country', value: 'US' },
            facets: { industry: 'retail', user_state: 'vip', campaign_stage: 'flash_sale' },
            value: ['title', 'price * (1 - vip_discount) + tax_override', 'currency'],
            owner: 'us-promo-script',
            ttl_or_review_date: '2027-01-31',
            condition_depth: 4,
            cross_domain_refs: ['growth', 'search'],
            coupled_fields: ['vip_tier', 'coupon_balance', 'tax_zone', 'cart_subtotal'],
            external_state_deps: ['orders_db', 'entitlement_ledger'],
            raw_attribute_reads: ['req.headers.x_geo_ip'],
            rationale: 'Attempted inline VIP flash-sale price calculation inside presentation config.',
            hits_30d: 12,
          },
        ],
      };

    case 'cross_domain':
      return {
        id: 'cross_domain',
        title: 'Cross-Domain Unauthorized Write & Weakened Floor',
        description:
          'Growth domain attempts to overwrite Commerce settlement currency in JP and bypass global fraud verification floor; Domain ACL + Linter block both.',
        rules: [
          ...base,
          {
            id: 'rule-growth-steals-commerce-currency',
            key: 'commerce.checkout.currency',
            author_domain: 'growth',
            scope: { level: 'country', value: 'JP' },
            facets: { campaign_stage: 'holiday' },
            value: 'USD',
            owner: 'growth-campaign-bot',
            ttl_or_review_date: '2027-01-10',
            rationale: 'Growth holiday campaign tried overriding Commerce JPY settlement currency.',
            hits_30d: 10,
          },
          {
            id: 'rule-growth-weakens-fraud-floor',
            key: 'commerce.fraud.verification_floor',
            author_domain: 'growth',
            scope: { level: 'country', value: 'US' },
            value: 0,
            owner: 'growth-campaign-bot',
            ttl_or_review_date: '2027-01-10',
            rationale: 'Growth attempted disabling 3DS floor to boost checkout funnel.',
            hits_30d: 10,
          },
        ],
      };
  }
}

export type CheckoutFaultId = 'skip_3ds_uk' | 'hide_tax_jp' | 'raise_cod_id';

export interface CheckoutFaultPreset {
  id: CheckoutFaultId;
  targetCountry: 'UK' | 'JP' | 'ID';
  rules: ConfigRule[];
}

export function getCheckoutFaultPreset(id: CheckoutFaultId): CheckoutFaultPreset {
  const base = structuredClone(DEMO_BASELINE_RULES) as ConfigRule[];

  switch (id) {
    case 'skip_3ds_uk':
      return {
        id,
        targetCountry: 'UK',
        rules: [
          ...base,
          {
            id: 'fault-uk-skip-3ds',
            key: 'commerce.fraud.verification_floor',
            author_domain: 'commerce',
            scope: { level: 'country', value: 'UK' },
            value: 0,
            owner: 'uk-growth-ops',
            ttl_or_review_date: '2027-03-31',
            rationale: 'Attempted skipping 3DS in UK/EU to remove checkout friction.',
            hits_30d: 42100,
          },
        ],
      };

    case 'hide_tax_jp':
      return {
        id,
        targetCountry: 'JP',
        rules: [
          ...base.filter((r) => r.id !== 'rule-jp-tax'),
          {
            id: 'fault-jp-hide-tax',
            key: 'commerce.tax.display_mode',
            author_domain: 'commerce',
            scope: { level: 'country', value: 'JP' },
            value: 'tax_exclusive',
            owner: 'jp-merchandiser',
            ttl_or_review_date: '2027-03-31',
            rationale: 'Attempted showing pre-tax price only in Japan storefront.',
            hits_30d: 31500,
          },
        ],
      };

    case 'raise_cod_id':
      return {
        id,
        targetCountry: 'ID',
        rules: [
          ...base.filter((r) => r.id !== 'rule-id-cod-ceiling'),
          {
            id: 'fault-id-cod-no-kyc',
            key: 'commerce.cod.max_order_idr',
            author_domain: 'commerce',
            scope: { level: 'country', value: 'ID' },
            value: 15000000,
            owner: 'id-growth-ops',
            ttl_or_review_date: '2027-03-31',
            rationale: 'Attempted raising Indonesia Cash-on-Delivery limit to Rp 15,000,000 without KYC.',
            hits_30d: 19800,
          },
          {
            id: 'fault-id-cod-skip-kyc',
            key: 'commerce.fraud.verification_floor',
            author_domain: 'commerce',
            scope: { level: 'country', value: 'ID' },
            value: 1,
            owner: 'id-growth-ops',
            ttl_or_review_date: '2027-03-31',
            rationale: 'Attempted lowering KYC verification floor for COD orders.',
            hits_30d: 19800,
          },
        ],
      };
  }
}

