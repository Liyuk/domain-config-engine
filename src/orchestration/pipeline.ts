import { LayerRegistry } from '../layers/registry.ts';
import { resolveRuntimeContext } from '../resolver/context.ts';
import { resolveAllForContext, type ResolutionSnapshot } from '../resolver/engine.ts';
import type {
  CommissionBaseFormula,
  CommissionPayoutContract,
  ConfigRule,
  ConfigValue,
  CrossDomainInvariantIssue,
  DomainPipelineResult,
  FulfillmentStateMachine,
  FundsSettlementContract,
  MarketingPromoContract,
  PayoutTrigger,
  RuntimeContext,
  RuntimeContextInput,
  SubsidySplit,
  TaxDisplayMode,
  TradeQuoteContract,
} from '../types.ts';

const DEFAULT_TAX_RATE_BPS: Record<string, number> = {
  US: 825,
  UK: 2000,
  JP: 1000,
  SG: 900,
  ID: 1100,
};

function pickCellValue(
  snap: ResolutionSnapshot,
  primaryKey: string,
  legacyKey?: string,
  fallback?: ConfigValue,
): ConfigValue | undefined {
  if (snap.by_key[primaryKey] !== undefined) {
    return snap.by_key[primaryKey].value;
  }
  if (legacyKey && snap.by_key[legacyKey] !== undefined) {
    return snap.by_key[legacyKey].value;
  }
  return fallback;
}

function normalizeTaxMode(raw: ConfigValue | undefined): TaxDisplayMode {
  if (raw === 'tax_inclusive' || raw === 'vat_inclusive') {
    return 'tax_inclusive';
  }
  return 'tax_exclusive';
}

function normalizeFulfillmentStateMachine(raw: ConfigValue | undefined): FulfillmentStateMachine {
  return raw === 'cod_delivery_confirm' ? 'cod_delivery_confirm' : 'online_preauth';
}

function normalizeSubsidySplit(raw: ConfigValue | undefined): SubsidySplit {
  if (raw === 'platform_100' || raw === 'merchant_100') {
    return raw;
  }
  return 'merchant_50_50';
}

function normalizeCommissionBaseFormula(raw: ConfigValue | undefined): CommissionBaseFormula {
  return raw === 'gross_pre_promo' ? 'gross_pre_promo' : 'net_after_promo_and_tax';
}

function normalizePayoutTrigger(raw: ConfigValue | undefined): PayoutTrigger {
  return raw === 'order_placed' ? 'order_placed' : 'delivery_confirmed';
}

function roundPct(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return Math.round((numerator / denominator) * 10000) / 100;
}

export function evaluateCrossDomainCoupling(
  trade: TradeQuoteContract,
  marketing: MarketingPromoContract,
  funds: FundsSettlementContract,
  commission: CommissionPayoutContract,
  ctx: RuntimeContext,
): CrossDomainInvariantIssue[] {
  const issues: CrossDomainInvariantIssue[] = [];

  // 1. DCE_MARGIN_DOUBLE_BLEED
  const doubleBleedByPolicy =
    marketing.funding_split === 'platform_100' &&
    marketing.discount_pct >= 15 &&
    commission.base_formula === 'gross_pre_promo';
  const marginCollapsed = commission.platform_net_margin_pct < 5;

  if (doubleBleedByPolicy || marginCollapsed) {
    issues.push({
      code: 'DCE_MARGIN_DOUBLE_BLEED',
      severity: 'error',
      domains: ['marketing', 'commission', 'funds'],
      key: 'commission.base_formula',
      message: doubleBleedByPolicy
        ? `Cross-domain double bleed in ${ctx.country}/${ctx.channel}: Marketing funds ${marketing.discount_pct}% coupon 100% by platform while Commission pays ${(commission.affiliate_rate_bps / 100).toFixed(1)}% on undiscounted gross_pre_promo (net margin ${commission.platform_net_margin_pct.toFixed(2)}%).`
        : `Platform unit economics collapsed in ${ctx.country}/${ctx.channel}: resolved net margin ${commission.platform_net_margin_pct.toFixed(2)}% is below the 5% floor.`,
      remediation:
        'Set commission.base_formula to "net_after_promo_and_tax" or share coupon cost (merchant_50_50 / merchant_100) so platform_net_margin_pct >= 5%.',
    });
  }

  // 2. DCE_PAYOUT_BEFORE_SETTLEMENT
  const requiredHoldDays = Math.max(
    funds.settlement_hold_days,
    Math.ceil(trade.refund_auto_approve_window_hours / 24),
  );
  const holdTooShort = commission.payout_hold_days < requiredHoldDays;
  const codImmediatePayout =
    funds.allowed_methods.includes('cod') && commission.payout_trigger === 'order_placed';

  if (holdTooShort || codImmediatePayout) {
    const reasons: string[] = [];
    if (holdTooShort) {
      reasons.push(
        `commission.payout_hold_days (T+${commission.payout_hold_days}) < max(funds T+${funds.settlement_hold_days}, refund ${Math.ceil(trade.refund_auto_approve_window_hours / 24)}d)`,
      );
    }
    if (codImmediatePayout) {
      reasons.push(
        'COD payment rail is enabled while commission.payout_trigger="order_placed" (pays creators before delivery collection)',
      );
    }
    issues.push({
      code: 'DCE_PAYOUT_BEFORE_SETTLEMENT',
      severity: 'error',
      domains: ['funds', 'trade', 'commission'],
      key: 'commission.payout_hold_days',
      message: `Irreversible payout before cash settlement in ${ctx.country}/${ctx.channel}: ${reasons.join('; ')}.`,
      remediation: `Raise commission.payout_hold_days >= ${requiredHoldDays} and require commission.payout_trigger = "delivery_confirmed" whenever COD is enabled.`,
    });
  }

  // 3. DCE_CLAWBACK_RISK_UNPROTECTED
  const refundUnprotected =
    commission.clawback_on_refund === false && trade.refund_auto_approve_window_hours > 0;
  const codKycUnprotected = trade.cod_max_order_usd > 150 && funds.verification_floor < 2;

  if (refundUnprotected || codKycUnprotected) {
    const reasons: string[] = [];
    if (refundUnprotected) {
      reasons.push(
        `commission.clawback_on_refund=false while trade.refund.auto_approve_window_hours=${trade.refund_auto_approve_window_hours}h`,
      );
    }
    if (codKycUnprotected) {
      reasons.push(
        `trade.cod.max_order_usd=$${trade.cod_max_order_usd} (> $150) while funds.fraud.verification_floor=${funds.verification_floor} (< 2)`,
      );
    }
    issues.push({
      code: 'DCE_CLAWBACK_RISK_UNPROTECTED',
      severity: 'error',
      domains: ['trade', 'funds', 'commission'],
      key: 'commission.clawback_on_refund',
      message: `Unprotected refund/COD clawback risk in ${ctx.country}/${ctx.channel}: ${reasons.join('; ')}.`,
      remediation:
        'Set commission.clawback_on_refund = true when self-serve refunds are open, and keep trade.cod.max_order_usd <= 150 unless funds.fraud.verification_floor >= 2.',
    });
  }

  return issues;
}

/**
 * Evaluates the 4 isolated business domains sequentially as an immutable contract pipeline:
 *   1. Trade -> TradeQuoteContract
 *   2. Marketing (reads TradeQuoteContract) -> MarketingPromoContract
 *   3. Funds (reads Trade + Marketing) -> FundsSettlementContract
 *   4. Commission (reads upstream contracts) -> CommissionPayoutContract + Platform Unit Economics
 *
 * All monetary amounts use exact integer-cent math; only percentages are rounded.
 */
export function evaluateDomainPipeline(
  registry: LayerRegistry,
  rules: readonly ConfigRule[],
  contextInput: RuntimeContextInput | RuntimeContext,
  orderGrossUsd = 200,
): DomainPipelineResult {
  const ctx: RuntimeContext =
    'context_hash' in contextInput
      ? contextInput
      : resolveRuntimeContext(contextInput);
  const snap = resolveAllForContext(registry, rules, ctx);

  // 1. TRADE DOMAIN
  const gross_list_cents = Math.max(0, Math.round(orderGrossUsd * 100));
  const currency = String(
    pickCellValue(snap, 'trade.checkout.currency', 'commerce.checkout.currency', 'USD'),
  );
  const tax_mode = normalizeTaxMode(
    pickCellValue(snap, 'trade.tax.display_mode', 'commerce.tax.display_mode', 'tax_exclusive'),
  );
  const tax_rate_bps = Math.max(
    0,
    Math.round(
      Number(
        pickCellValue(
          snap,
          'trade.tax.rate_bps',
          undefined,
          DEFAULT_TAX_RATE_BPS[ctx.country] ?? 825,
        ),
      ),
    ),
  );
  const fulfillment_state_machine = normalizeFulfillmentStateMachine(
    pickCellValue(snap, 'trade.fulfillment.state_machine', undefined, 'online_preauth'),
  );
  const refund_auto_approve_window_hours = Math.max(
    0,
    Math.round(
      Number(
        pickCellValue(
          snap,
          'trade.refund.auto_approve_window_hours',
          'commerce.refund.auto_approve_window_hours',
          12,
        ),
      ),
    ),
  );
  const legacyCodIdr = snap.by_key['commerce.cod.max_order_idr']?.value;
  const fallbackCodUsd =
    typeof legacyCodIdr === 'number' ? Math.round(legacyCodIdr / 15000) : 100;
  const cod_max_order_usd = Math.max(
    0,
    Math.round(Number(pickCellValue(snap, 'trade.cod.max_order_usd', undefined, fallbackCodUsd))),
  );
  const bnpl_enabled = Boolean(
    pickCellValue(snap, 'trade.bnpl.enabled', 'commerce.bnpl.enabled', false),
  );
  const rawCardFields = pickCellValue(
    snap,
    'presentation.product_card.fields',
    undefined,
    ['title', 'price', 'currency'],
  );
  const product_card_fields = Object.freeze(
    Array.isArray(rawCardFields) ? [...rawCardFields] : ['title', 'price', 'currency'],
  );
  const rawStages = pickCellValue(
    snap,
    'orchestration.order.stages',
    'orchestration.checkout.stages',
    ['resolve_context', 'trade_quote', 'marketing_promo', 'funds_authorize', 'commission_accrue', 'render'],
  );
  const checkout_stages = Object.freeze(Array.isArray(rawStages) ? [...rawStages] : []);
  const rawDisclosures = pickCellValue(
    snap,
    'operations.compliance.disclosures',
    undefined,
    ['terms_of_service', 'privacy_notice'],
  );
  const disclosures = Object.freeze(Array.isArray(rawDisclosures) ? [...rawDisclosures] : []);
  const date_format = String(
    pickCellValue(snap, 'presentation.locale.date_format', undefined, 'YYYY-MM-DD'),
  );

  let customer_tax_basis_cents: number;
  let tax_cents: number;
  let customer_list_payable_cents: number;
  if (tax_mode === 'tax_inclusive') {
    customer_tax_basis_cents = Math.round((gross_list_cents * 10000) / (10000 + tax_rate_bps));
    tax_cents = gross_list_cents - customer_tax_basis_cents;
    customer_list_payable_cents = gross_list_cents;
  } else {
    customer_tax_basis_cents = gross_list_cents;
    tax_cents = Math.round((gross_list_cents * tax_rate_bps) / 10000);
    customer_list_payable_cents = gross_list_cents + tax_cents;
  }

  const trade: TradeQuoteContract = Object.freeze({
    contract_type: 'TradeQuoteContract',
    context_hash: ctx.context_hash,
    currency,
    tax_mode,
    tax_rate_bps,
    fulfillment_state_machine,
    refund_auto_approve_window_hours,
    cod_max_order_usd,
    bnpl_enabled,
    gross_list_cents,
    tax_cents,
    customer_tax_basis_cents,
    customer_list_payable_cents,
    product_card_fields,
    checkout_stages,
    disclosures,
    date_format,
  });

  // 2. MARKETING DOMAIN (reads TradeQuoteContract, never mutates tax or funds hold)
  const promo_enabled = Boolean(pickCellValue(snap, 'marketing.promo.enabled', undefined, true));
  const rawDiscountPct = Number(
    pickCellValue(snap, 'marketing.promo.discount_pct', undefined, 0),
  );
  const discount_pct = promo_enabled ? Math.max(0, Math.min(100, rawDiscountPct)) : 0;
  const stacking_allowed = Boolean(
    pickCellValue(snap, 'marketing.promo.stacking_allowed', undefined, false),
  );
  const funding_split = normalizeSubsidySplit(
    pickCellValue(snap, 'marketing.promo.funding_split', undefined, 'merchant_50_50'),
  );
  const campaign_variant = String(
    pickCellValue(
      snap,
      'marketing.campaign.banner_variant',
      'growth.campaign.banner_variant',
      'evergreen_standard',
    ),
  );

  const customer_discount_cents = Math.round((trade.gross_list_cents * discount_pct) / 100);
  let platform_subsidy_cents: number;
  if (funding_split === 'platform_100') {
    platform_subsidy_cents = customer_discount_cents;
  } else if (funding_split === 'merchant_100') {
    platform_subsidy_cents = 0;
  } else {
    platform_subsidy_cents = Math.round(customer_discount_cents / 2);
  }
  const merchant_subsidy_cents = customer_discount_cents - platform_subsidy_cents;
  const customer_payable_cents = Math.max(
    0,
    trade.customer_list_payable_cents - customer_discount_cents,
  );

  const marketing: MarketingPromoContract = Object.freeze({
    contract_type: 'MarketingPromoContract',
    context_hash: ctx.context_hash,
    promo_enabled,
    discount_pct,
    stacking_allowed,
    funding_split,
    campaign_variant,
    customer_discount_cents,
    platform_subsidy_cents,
    merchant_subsidy_cents,
    customer_payable_cents,
  });

  // 3. FUNDS DOMAIN (reads TradeQuoteContract + MarketingPromoContract)
  const rawMethods = pickCellValue(
    snap,
    'funds.payment.allowed_methods',
    'commerce.payment.allowed_methods',
    ['card'],
  );
  const allowed_methods = Object.freeze(Array.isArray(rawMethods) ? [...rawMethods] : ['card']);
  const selected_method =
    trade.fulfillment_state_machine === 'cod_delivery_confirm' && allowed_methods.includes('cod')
      ? 'cod'
      : (allowed_methods[0] ?? 'card');

  const fraudCell =
    snap.by_key['funds.fraud.verification_floor'] ??
    snap.by_key['commerce.fraud.verification_floor'];
  const verification_floor = Math.max(0, Math.round(Number(fraudCell?.value ?? 2)));
  const verification_locked = Boolean(fraudCell?.sourceProvenance.lock_reason);
  const payment_fee_bps = Math.max(
    0,
    Math.round(Number(pickCellValue(snap, 'funds.payment.fee_bps', undefined, 290))),
  );
  const settlement_hold_days = Math.max(
    0,
    Math.round(Number(pickCellValue(snap, 'funds.settlement.hold_days', undefined, 3))),
  );
  const processing_fee_cents = Math.round(
    (marketing.customer_payable_cents * payment_fee_bps) / 10000,
  );
  const tax_remittance_cents = trade.tax_cents;
  const net_settled_cash_cents = marketing.customer_payable_cents;

  const funds: FundsSettlementContract = Object.freeze({
    contract_type: 'FundsSettlementContract',
    context_hash: ctx.context_hash,
    allowed_methods,
    selected_method,
    verification_floor,
    verification_locked,
    payment_fee_bps,
    processing_fee_cents,
    settlement_hold_days,
    tax_remittance_cents,
    net_settled_cash_cents,
  });

  // 4. COMMISSION DOMAIN (reads upstream immutable contracts + computes Unit Economics)
  const affiliate_enabled = Boolean(
    pickCellValue(snap, 'commission.affiliate.enabled', undefined, true),
  );
  const base_formula = normalizeCommissionBaseFormula(
    pickCellValue(snap, 'commission.base_formula', undefined, 'net_after_promo_and_tax'),
  );
  const rawRateBps = Number(
    pickCellValue(snap, 'commission.affiliate.rate_bps', undefined, 500),
  );
  const affiliate_rate_bps = affiliate_enabled ? Math.max(0, Math.round(rawRateBps)) : 0;
  const payout_hold_days = Math.max(
    0,
    Math.round(Number(pickCellValue(snap, 'commission.payout_hold_days', undefined, 7))),
  );
  const payout_trigger = normalizePayoutTrigger(
    pickCellValue(snap, 'commission.payout_trigger', undefined, 'delivery_confirmed'),
  );
  const clawback_on_refund = Boolean(
    pickCellValue(snap, 'commission.clawback_on_refund', undefined, true),
  );

  const commission_basis_cents =
    base_formula === 'gross_pre_promo'
      ? trade.gross_list_cents
      : Math.max(0, marketing.customer_payable_cents - trade.tax_cents);
  const creator_commission_cents = Math.round(
    (commission_basis_cents * affiliate_rate_bps) / 10000,
  );
  const platform_net_margin_cents =
    funds.net_settled_cash_cents -
    funds.tax_remittance_cents -
    funds.processing_fee_cents -
    marketing.platform_subsidy_cents -
    creator_commission_cents;
  const platform_net_margin_pct = roundPct(platform_net_margin_cents, trade.gross_list_cents);

  const commission: CommissionPayoutContract = Object.freeze({
    contract_type: 'CommissionPayoutContract',
    context_hash: ctx.context_hash,
    affiliate_enabled,
    base_formula,
    commission_basis_cents,
    affiliate_rate_bps,
    creator_commission_cents,
    payout_hold_days,
    payout_trigger,
    clawback_on_refund,
    platform_net_margin_cents,
    platform_net_margin_pct,
  });

  const issues = Object.freeze(
    evaluateCrossDomainCoupling(trade, marketing, funds, commission, ctx),
  );

  return Object.freeze({
    runtime_context: ctx,
    order_gross_usd: orderGrossUsd,
    trade,
    marketing,
    funds,
    commission,
    issues,
    healthy: issues.length === 0,
  });
}
