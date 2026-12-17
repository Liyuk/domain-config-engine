import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ALL_CHANNELS,
  ALL_COUNTRIES,
  createDemoRegistry,
  evaluateDomainPipeline,
  getDemoScenario,
  getWorkbenchScenarioConfig,
  lintConfiguration,
  type ConfigRule,
} from '../src/index.ts';

describe('4-Domain Immutable Pipeline & Cross-Domain Coupling Invariants', () => {
  const registry = createDemoRegistry();
  const baseline = getDemoScenario('baseline');

  it('evaluates immutable 4-domain contracts with exact integer-cent Unit Economics across all markets and scenarios', () => {
    const scenarios = ['standard_order', 'holiday_promo_affiliate', 'cod_high_risk'] as const;
    const amounts = [100, 250, 500] as const;

    for (const sid of scenarios) {
      const cfg = getWorkbenchScenarioConfig(sid);
      for (const country of ALL_COUNTRIES) {
        for (const channel of ALL_CHANNELS) {
          for (const gross of amounts) {
            const out = evaluateDomainPipeline(
              registry,
              cfg.rules,
              {
                country,
                channel,
                campaign_stage: cfg.campaignStage,
              },
              gross,
            );

            assert.equal(out.healthy, true);
            assert.equal(out.issues.length, 0);
            assert.ok(Object.isFrozen(out));
            assert.ok(Object.isFrozen(out.trade));
            assert.ok(Object.isFrozen(out.marketing));
            assert.ok(Object.isFrozen(out.funds));
            assert.ok(Object.isFrozen(out.commission));

            // Exact integer-cent waterfall identity
            const computedMargin =
              out.funds.net_settled_cash_cents -
              out.funds.tax_remittance_cents -
              out.funds.processing_fee_cents -
              out.marketing.platform_subsidy_cents -
              out.commission.creator_commission_cents;
            assert.equal(computedMargin, out.commission.platform_net_margin_cents);
            assert.equal(Number.isInteger(out.trade.tax_cents), true);
            assert.equal(Number.isInteger(out.marketing.customer_discount_cents), true);
            assert.equal(Number.isInteger(out.funds.processing_fee_cents), true);
            assert.equal(Number.isInteger(out.commission.creator_commission_cents), true);
          }
        }
      }
    }
  });

  it('computes UK tax_inclusive VAT vs US tax_exclusive state tax accurately in Holiday Promo + Affiliate', () => {
    const cfg = getWorkbenchScenarioConfig('holiday_promo_affiliate');
    const uk = evaluateDomainPipeline(
      registry,
      cfg.rules,
      { country: 'UK', channel: 'web', campaign_stage: cfg.campaignStage },
      200,
    );
    assert.equal(uk.trade.currency, 'GBP');
    assert.equal(uk.trade.tax_mode, 'tax_inclusive');
    assert.equal(uk.trade.customer_list_payable_cents, 20000);
    assert.equal(uk.trade.tax_cents, 3333); // 20000 - round(20000 * 10000 / 12000)
    assert.equal(uk.marketing.discount_pct, 15);
    assert.equal(uk.marketing.customer_discount_cents, 3000);
    assert.equal(uk.marketing.platform_subsidy_cents, 1500);
    assert.equal(uk.marketing.merchant_subsidy_cents, 1500);
    assert.equal(uk.marketing.customer_payable_cents, 17000);
    assert.equal(uk.commission.base_formula, 'net_after_promo_and_tax');
    assert.equal(uk.commission.commission_basis_cents, 17000 - 3333);

    const us = evaluateDomainPipeline(
      registry,
      cfg.rules,
      { country: 'US', channel: 'web', campaign_stage: cfg.campaignStage },
      200,
    );
    assert.equal(us.trade.currency, 'USD');
    assert.equal(us.trade.tax_mode, 'tax_exclusive');
    assert.equal(us.trade.tax_cents, 1650);
    assert.equal(us.trade.customer_list_payable_cents, 21650);
  });

  it('triggers DCE_MARGIN_DOUBLE_BLEED on structural double-bleed AND when net margin drops below 5%', () => {
    // 1. Structural double-bleed (platform_100 + 20% + gross_pre_promo)
    const doubleBleed = getDemoScenario('double_bleed');
    const report1 = lintConfiguration(registry, doubleBleed.rules);
    assert.equal(report1.passed, false);
    assert.ok(report1.diagnostics.some((d) => d.code === 'DCE_MARGIN_DOUBLE_BLEED'));

    // 2. Numeric margin collapse (< 5%) even with net_after_promo_and_tax
    const collapsedRules: ConfigRule[] = [
      ...baseline.rules,
      {
        id: 'test-extreme-discount',
        key: 'marketing.promo.discount_pct',
        author_domain: 'marketing',
        scope: { level: 'global', value: 'global' },
        value: 42,
        owner: 'marketing-promo-lead',
        ttl_or_review_date: '2027-06-30',
        rationale: '42% platform-funded coupon.',
        hits_30d: 100,
      },
      {
        id: 'test-extreme-split',
        key: 'marketing.promo.funding_split',
        author_domain: 'marketing',
        scope: { level: 'global', value: 'global' },
        value: 'platform_100',
        owner: 'marketing-budget-lead',
        ttl_or_review_date: '2027-06-30',
        rationale: 'Platform absorbs 100%.',
        hits_30d: 100,
      },
      {
        id: 'test-extreme-aff',
        key: 'commission.affiliate.rate_bps',
        author_domain: 'commission',
        scope: { level: 'global', value: 'global' },
        value: 1500,
        owner: 'commission-payout-lead',
        ttl_or_review_date: '2027-06-30',
        rationale: '15% creator payout.',
        hits_30d: 100,
      },
    ];
    const pipe = evaluateDomainPipeline(registry, collapsedRules, { country: 'UK', channel: 'web' }, 200);
    assert.ok(pipe.commission.platform_net_margin_pct < 5);
    assert.ok(pipe.issues.some((i) => i.code === 'DCE_MARGIN_DOUBLE_BLEED'));
  });

  it('triggers DCE_PAYOUT_BEFORE_SETTLEMENT on early payout hold and COD order_placed trigger', () => {
    const scenario = getDemoScenario('payout_before_settlement');
    const report = lintConfiguration(registry, scenario.rules);
    assert.equal(report.passed, false);
    assert.ok(report.diagnostics.some((d) => d.code === 'DCE_PAYOUT_BEFORE_SETTLEMENT'));

    // Also verify COD + order_placed alone triggers even if hold_days is large
    const codEarlyRules: ConfigRule[] = [
      ...baseline.rules,
      {
        id: 'test-cod-order-placed',
        key: 'commission.payout_trigger',
        author_domain: 'commission',
        scope: { level: 'country', value: 'ID' },
        value: 'order_placed',
        owner: 'commission-payout-lead',
        ttl_or_review_date: '2027-06-30',
        rationale: 'Pays on order_placed in COD market.',
        hits_30d: 100,
      },
    ];
    const idPipe = evaluateDomainPipeline(registry, codEarlyRules, { country: 'ID', channel: 'web' }, 200);
    assert.ok(idPipe.issues.some((i) => i.code === 'DCE_PAYOUT_BEFORE_SETTLEMENT'));
  });

  it('triggers DCE_CLAWBACK_RISK_UNPROTECTED on disabled clawback or high COD with weak verification floor', () => {
    const scenario = getDemoScenario('clawback_unprotected');
    const report = lintConfiguration(registry, scenario.rules);
    assert.equal(report.passed, false);
    assert.ok(report.diagnostics.some((d) => d.code === 'DCE_CLAWBACK_RISK_UNPROTECTED'));
    assert.ok(report.diagnostics.some((d) => d.code === 'DCE_LOCKED_FLOOR_VIOLATION'));

    // High COD > $150 + attempted floor < 2
    const codWeakKycRules: ConfigRule[] = [
      ...baseline.rules.filter((r) => r.id !== 'rule-id-cod-ceiling'),
      {
        id: 'test-high-cod-usd',
        key: 'trade.cod.max_order_usd',
        author_domain: 'trade',
        scope: { level: 'country', value: 'ID' },
        value: 250,
        owner: 'id-risk-lead',
        ttl_or_review_date: '2027-06-30',
        rationale: 'Raise COD limit to $250.',
        hits_30d: 100,
      },
      {
        id: 'test-weak-floor-id',
        key: 'funds.fraud.verification_floor',
        author_domain: 'funds',
        scope: { level: 'country', value: 'ID' },
        value: 1,
        owner: 'id-risk-lead',
        ttl_or_review_date: '2027-06-30',
        rationale: 'Lower floor to 1.',
        hits_30d: 100,
      },
    ];
    const codLint = lintConfiguration(registry, codWeakKycRules);
    assert.equal(codLint.passed, false);
    assert.ok(codLint.diagnostics.some((d) => d.code === 'DCE_CLAWBACK_RISK_UNPROTECTED'));
    assert.ok(codLint.diagnostics.some((d) => d.code === 'DCE_LOCKED_FLOOR_VIOLATION'));
  });

  it('remains compatible with legacy commerce.* rulesets under strict lint', () => {
    const legacyRules: ConfigRule[] = [
      {
        id: 'legacy-checkout',
        key: 'commerce.checkout.enabled',
        author_domain: 'commerce',
        scope: { level: 'global', value: 'global' },
        value: true,
        owner: 'commerce-core-lead',
        ttl_or_review_date: '2027-06-30',
        rationale: 'Legacy checkout switch.',
        hits_30d: 5000,
      },
      {
        id: 'legacy-uk-currency',
        key: 'commerce.checkout.currency',
        author_domain: 'commerce',
        scope: { level: 'country', value: 'UK' },
        value: 'GBP',
        owner: 'commerce-settlement-lead',
        ttl_or_review_date: '2027-12-31',
        rationale: 'Legacy UK currency.',
        hits_30d: 5000,
      },
      {
        id: 'legacy-jp-3ds',
        key: 'commerce.fraud.verification_floor',
        author_domain: 'commerce',
        scope: { level: 'country', value: 'JP' },
        value: 3,
        owner: 'jp-risk-lead',
        ttl_or_review_date: '2027-12-31',
        rationale: 'Legacy JP 3DS.',
        hits_30d: 5000,
      },
    ];
    const report = lintConfiguration(registry, legacyRules);
    assert.equal(report.passed, true);
    assert.equal(report.error_count, 0);
    assert.equal(report.warning_count, 0);
  });
});
