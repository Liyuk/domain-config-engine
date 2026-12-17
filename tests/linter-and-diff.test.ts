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
          c.key === 'commerce.refund.auto_approve_window_hours' &&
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
      'commerce.refund.auto_approve_window_hours',
    );
    assert.ok(res.promoted);
    assert.equal(res.promoted.matching_markets.length, 3);

    const afterCandidates = detectSharedCorePromotions(registry, res.updatedRules);
    assert.equal(
      afterCandidates.some((c) => c.key === 'commerce.refund.auto_approve_window_hours'),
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

  it('blocks all 3 Checkout Sandbox fault-injection presets via CI guardrails', () => {
    const skip3ds = getCheckoutFaultPreset('skip_3ds_uk');
    const skip3dsLint = lintConfiguration(registry, skip3ds.rules);
    assert.equal(skip3dsLint.passed, false);
    assert.ok(skip3dsLint.diagnostics.some((d) => d.code === 'DCE_LOCKED_FLOOR_VIOLATION'));

    const hideTax = getCheckoutFaultPreset('hide_tax_jp');
    const hideTaxLint = lintConfiguration(registry, hideTax.rules);
    assert.equal(hideTaxLint.passed, false);
    assert.ok(hideTaxLint.diagnostics.some((d) => d.code === 'DCE_STATUTORY_TAX_DISPLAY'));

    const raiseCod = getCheckoutFaultPreset('raise_cod_id');
    const raiseCodLint = lintConfiguration(registry, raiseCod.rules);
    assert.equal(raiseCodLint.passed, false);
    const raiseCodes = new Set(raiseCodLint.diagnostics.map((d) => d.code));
    assert.ok(raiseCodes.has('DCE_RISK_CEILING_EXCEEDED'));
    assert.ok(raiseCodes.has('DCE_LOCKED_FLOOR_VIOLATION'));
  });
});
