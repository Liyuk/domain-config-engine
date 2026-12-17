import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CONFIG_LAYERS,
  REAL_INDUSTRY_CASES,
  RELEASE_STATES,
  UI_DICT,
  createDemoRegistry,
  getDemoScenario,
  getIndustryCaseById,
  lintConfiguration,
  localizeAction,
  localizeBlastRadius,
  localizeDiagnostic,
  localizeDomain,
  localizeLayer,
  localizeLockReason,
  localizeMergeTraceNote,
  localizeReleaseState,
  resolveAllForContext,
  type IndustryCaseId,
} from '../src/index.ts';

describe('Real-World Industry Case Presets & Bilingual EN/ZH i18n', () => {
  const registry = createDemoRegistry();

  it('defines 3 verified industry case presets with valid resolver targets and citations', () => {
    assert.equal(REAL_INDUSTRY_CASES.length, 3);
    const ids: IndustryCaseId[] = [
      'shopify_markets',
      'flag_sprawl_200',
      'multi_market_compliance',
    ];

    for (const id of ids) {
      const preset = getIndustryCaseById(id);
      assert.ok(preset.title_en.length > 0 && preset.title_zh.length > 0);
      assert.ok(preset.pitfall_en.length > 0 && preset.pitfall_zh.length > 0);
      assert.ok(preset.engine_fix_en.length > 0 && preset.engine_fix_zh.length > 0);
      assert.ok(preset.citations.length >= 3);
      for (const cit of preset.citations) {
        assert.match(cit.url, /^https:\/\//);
        assert.ok(cit.label_en.length > 0 && cit.label_zh.length > 0);
      }

      // Verify resolver target resolves cleanly against real engine & registry
      assert.ok(registry.has(preset.resolver_target.selectedKey));
      const scenario = getDemoScenario(preset.resolver_target.scenario);
      const snap = resolveAllForContext(registry, scenario.rules, {
        country: preset.resolver_target.country,
        channel: preset.resolver_target.channel,
        industry: preset.resolver_target.industry,
        user_state: preset.resolver_target.user_state,
        campaign_stage: preset.resolver_target.campaign_stage,
      });
      assert.ok(snap.by_key[preset.resolver_target.selectedKey]);
    }
  });

  it('verifies case 1 (Shopify Markets) blocks unauthorized child expansion and case 2 catches Shadow-Tx', () => {
    const shopify = getIndustryCaseById('shopify_markets');
    const shopifySnap = resolveAllForContext(
      registry,
      getDemoScenario(shopify.resolver_target.scenario).rules,
      shopify.resolver_target,
    );
    const paymentCell = shopifySnap.by_key[shopify.resolver_target.selectedKey]!;
    assert.deepEqual(paymentCell.sourceProvenance.blocked_additions, ['crypto_voucher']);

    const flagSprawl = getIndustryCaseById('flag_sprawl_200');
    const lint = lintConfiguration(
      registry,
      getDemoScenario(flagSprawl.resolver_target.scenario).rules,
    );
    assert.equal(lint.passed, false);
    assert.ok(lint.scorecard.max_explanation_cost > 20);

    const compliance = getIndustryCaseById('multi_market_compliance');
    const jpSnap = resolveAllForContext(
      registry,
      getDemoScenario(compliance.resolver_target.scenario).rules,
      compliance.resolver_target,
    );
    assert.equal(jpSnap.by_key['funds.fraud.verification_floor']!.value, 3);
    assert.equal(jpSnap.by_key['trade.checkout.currency']!.value, 'JPY');
  });

  it('provides complete EN and ZH translations for all 4 MECE tabs, layers, states, and diagnostics', () => {
    assert.deepEqual(Object.keys(UI_DICT.en), Object.keys(UI_DICT.zh));
    assert.deepEqual(Object.keys(UI_DICT.en.tabs), ['overview', 'explorer', 'guardrails', 'release']);
    assert.deepEqual(Object.keys(UI_DICT.zh.tabs), ['overview', 'explorer', 'guardrails', 'release']);
    assert.deepEqual(Object.keys(UI_DICT.en.prGate), Object.keys(UI_DICT.zh.prGate));
    for (const key of Object.keys(UI_DICT.en.prGate) as Array<keyof typeof UI_DICT.en.prGate>) {
      assert.ok(UI_DICT.en.prGate[key].length > 0);
      assert.ok(UI_DICT.zh.prGate[key].length > 0);
    }
    assert.equal(UI_DICT.en.overview.ownershipRows.length, 4);
    assert.equal(UI_DICT.zh.overview.ownershipRows.length, 4);
    assert.equal(UI_DICT.en.overview.workedSteps.length, 4);
    assert.equal(UI_DICT.zh.overview.workedSteps.length, 4);
    assert.equal(UI_DICT.en.overview.marketRows.length, 5);
    assert.equal(UI_DICT.zh.overview.marketRows.length, 5);

    for (const layer of CONFIG_LAYERS) {
      assert.ok(localizeLayer(layer, 'en').length > 0);
      assert.ok(localizeLayer(layer, 'zh').length > 0);
      assert.notEqual(localizeLayer(layer, 'en'), localizeLayer(layer, 'zh'));
    }

    for (const st of RELEASE_STATES) {
      assert.equal(localizeReleaseState(st, 'en'), st);
      assert.ok(localizeReleaseState(st, 'zh').includes(st));
      assert.notEqual(localizeReleaseState(st, 'zh'), st);
    }

    assert.notEqual(localizeDomain('trade', 'zh'), 'trade');
    assert.notEqual(localizeDomain('marketing', 'zh'), 'marketing');
    assert.notEqual(localizeDomain('funds', 'zh'), 'funds');
    assert.notEqual(localizeDomain('commission', 'zh'), 'commission');
    assert.notEqual(localizeBlastRadius('money', 'zh'), 'money');
    assert.notEqual(localizeAction('blocked_expansion', 'zh'), 'blocked_expansion');
    assert.match(
      localizeLockReason('Raised locked floor to 3 at country:JP', 'zh'),
      /安全底线/,
    );

    const shadowLint = lintConfiguration(registry, getDemoScenario('shadow_tx').rules);
    for (const diag of shadowLint.diagnostics) {
      const zhDiag = localizeDiagnostic(diag, 'zh');
      assert.ok(zhDiag.message.length > 0);
      assert.ok(zhDiag.remediation.length > 0);
    }

    const ukSnap = resolveAllForContext(registry, getDemoScenario('baseline').rules, {
      country: 'UK',
      channel: 'web',
    });
    for (const step of ukSnap.by_key['funds.payment.allowed_methods']!.sourceProvenance.merge_trace) {
      const zhNote = localizeMergeTraceNote(step, 'zh');
      assert.ok(zhNote.length > 0);
    }
  });
});
