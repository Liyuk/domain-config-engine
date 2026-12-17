import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeBlastRadiusDiff,
  createDemoRegistry,
  detectSharedCorePromotions,
  getCheckoutFaultPreset,
  getDemoScenario,
  lintConfiguration,
  promoteSharedCore,
} from '../src/index.ts';

describe('Static Boundary Linter, Blast-Radius Diff & Shared-Core Promotion', () => {
  const registry = createDemoRegistry();
  const baseline = getDemoScenario('baseline');

  it('passes baseline with 0 errors and detects >= 3 market shared-core promotion candidates', () => {
    const report = lintConfiguration(registry, baseline.rules);
    assert.equal(report.passed, true);
    assert.equal(report.error_count, 0);
    assert.ok(report.scorecard.max_explanation_cost <= 12);

    const candidates = detectSharedCorePromotions(registry, baseline.rules);
    assert.ok(
      candidates.some(
        (c) =>
          c.key === 'trade.refund.auto_approve_window_hours' &&
          c.matching_markets.length === 3,
      ),
    );
  });

  it('promotes 3-market duplicated override to global core cleanly', () => {
    const beforeCandidates = detectSharedCorePromotions(registry, baseline.rules);
    assert.ok(beforeCandidates.length >= 2);

    const res = promoteSharedCore(
      registry,
      baseline.rules,
      'trade.refund.auto_approve_window_hours',
    );
    assert.ok(res.promoted);
    assert.equal(res.promoted.matching_markets.length, 3);

    const afterCandidates = detectSharedCorePromotions(registry, res.updatedRules);
    assert.equal(
      afterCandidates.some((c) => c.key === 'trade.refund.auto_approve_window_hours'),
      false,
    );
  });

  it('rejects Shadow-Transaction formula, elevated Explanation Cost (>20), and raw attribute leak', () => {
    const shadow = getDemoScenario('shadow_tx');
    const report = lintConfiguration(registry, shadow.rules);
    assert.equal(report.passed, false);
    assert.ok(report.scorecard.max_explanation_cost > 20);

    const codes = new Set(report.diagnostics.map((d) => d.code));
    assert.ok(codes.has('DCE_SHADOW_TRANSACTION'));
    assert.ok(codes.has('DCE_EXPLANATION_COST_EXCEEDED'));
    assert.ok(codes.has('DCE_RAW_ATTRIBUTE_LEAK'));
  });

  it('detects HTTP 200-OK Silent Failure across all 15 web cells when price is dropped', () => {
    const silent = getDemoScenario('silent_200');
    const report = lintConfiguration(registry, silent.rules);
    assert.equal(report.passed, false);
    assert.ok(report.diagnostics.some((d) => d.code === 'DCE_SILENT_200_CONTRACT_DROP'));

    const diff = computeBlastRadiusDiff(registry, baseline.rules, silent.rules);
    assert.equal(diff.total_cells, 30);
    assert.equal(diff.changed_cells, 15);
    assert.equal(diff.silent_200_count, 15);
    assert.equal(diff.critical_cells_touched, 15);
  });

  it('rejects cross-domain unauthorized writes and locked_floor weakening', () => {
    const cross = getDemoScenario('cross_domain');
    const report = lintConfiguration(registry, cross.rules);
    assert.equal(report.passed, false);

    const codes = new Set(report.diagnostics.map((d) => d.code));
    assert.ok(codes.has('DCE_CROSS_DOMAIN_WRITE'));
    assert.ok(codes.has('DCE_LOCKED_FLOOR_VIOLATION'));
  });

  it('blocks all 4 Cross-Domain Coupling Fault presets via CI guardrails', () => {
    const mktFunds = getCheckoutFaultPreset('marketing_writes_funds');
    const mktFundsLint = lintConfiguration(registry, mktFunds.rules);
    assert.equal(mktFundsLint.passed, false);
    assert.ok(mktFundsLint.diagnostics.some((d) => d.code === 'DCE_CROSS_DOMAIN_WRITE'));

    const doubleBleed = getCheckoutFaultPreset('double_bleed');
    const doubleBleedLint = lintConfiguration(registry, doubleBleed.rules);
    assert.equal(doubleBleedLint.passed, false);
    assert.ok(doubleBleedLint.diagnostics.some((d) => d.code === 'DCE_MARGIN_DOUBLE_BLEED'));

    const earlyPayout = getCheckoutFaultPreset('payout_before_settlement');
    const earlyPayoutLint = lintConfiguration(registry, earlyPayout.rules);
    assert.equal(earlyPayoutLint.passed, false);
    assert.ok(earlyPayoutLint.diagnostics.some((d) => d.code === 'DCE_PAYOUT_BEFORE_SETTLEMENT'));

    const clawback3ds = getCheckoutFaultPreset('clawback_and_3ds_bypass');
    const clawback3dsLint = lintConfiguration(registry, clawback3ds.rules);
    assert.equal(clawback3dsLint.passed, false);
    const codes = new Set(clawback3dsLint.diagnostics.map((d) => d.code));
    assert.ok(codes.has('DCE_CLAWBACK_RISK_UNPROTECTED'));
    assert.ok(codes.has('DCE_LOCKED_FLOOR_VIOLATION'));
  });
});
