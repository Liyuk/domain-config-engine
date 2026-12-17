import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createDemoRegistry,
  getDemoScenario,
  projectToDomainConsumer,
  resolveAllForContext,
  resolveRuntimeContext,
} from '../src/index.ts';

describe('Single-Pass Inheritance Engine & Cell-Level Provenance', () => {
  const registry = createDemoRegistry();
  const baseline = getDemoScenario('baseline');

  it('normalizes RuntimeContext deterministically into immutable hashed snapshot', () => {
    const ctx1 = resolveRuntimeContext({ country: 'JP', channel: 'app' });
    const ctx2 = resolveRuntimeContext({
      country: 'JP',
      channel: 'app',
      industry: 'retail',
      user_state: 'anonymous',
      campaign_stage: 'baseline',
    });
    assert.equal(ctx1.region, 'apac');
    assert.equal(ctx1.context_hash, ctx2.context_hash);
    assert.ok(Object.isFrozen(ctx1));
  });

  it('solves Shopify child-cannot-subtract gap with restricted_intersect', () => {
    const ukSnap = resolveAllForContext(registry, baseline.rules, {
      country: 'UK',
      channel: 'web',
    });
    const payments = ukSnap.by_key['funds.payment.allowed_methods']!;
    assert.deepEqual(payments.value, ['card', 'apple_pay', 'paypal']);
    assert.equal(payments.sourceProvenance.winning_scope, 'country');
    assert.equal(payments.sourceProvenance.winning_scope_label, 'country:UK');
    assert.ok(
      payments.sourceProvenance.merge_trace.some(
        (step) =>
          step.scope_label === 'country:UK' &&
          step.action === 'intersect' &&
          step.note.includes('sepa'),
      ),
    );

    // Digital goods in Indonesia subtracts COD cleanly
    const idDigital = resolveAllForContext(registry, baseline.rules, {
      country: 'ID',
      industry: 'digital_goods',
      channel: 'app',
    });
    assert.deepEqual(idDigital.by_key['funds.payment.allowed_methods']!.value, [
      'card',
      'google_pay',
    ]);
  });

  it('blocks unauthorized child expansion under restricted_intersect', () => {
    const scenario = getDemoScenario('uk_payment_narrowing');
    const ukSnap = resolveAllForContext(registry, scenario.rules, {
      country: 'UK',
      channel: 'web',
    });
    const payments = ukSnap.by_key['funds.payment.allowed_methods']!;
    assert.deepEqual(payments.value, ['card', 'apple_pay']);
    assert.deepEqual(payments.sourceProvenance.blocked_additions, ['crypto_voucher']);
  });

  it('enforces locked_floor raising (JP=3) and blocks weakening (ID flash_sale=1 -> 2)', () => {
    const jpSnap = resolveAllForContext(registry, baseline.rules, {
      country: 'JP',
      channel: 'web',
    });
    assert.equal(jpSnap.by_key['funds.fraud.verification_floor']!.value, 3);

    const scenario = getDemoScenario('uk_payment_narrowing');
    const idFlashSnap = resolveAllForContext(registry, scenario.rules, {
      country: 'ID',
      channel: 'app',
      campaign_stage: 'flash_sale',
    });
    const fraud = idFlashSnap.by_key['funds.fraud.verification_floor']!;
    assert.equal(fraud.value, 2);
    assert.match(fraud.sourceProvenance.lock_reason ?? '', /locked floor is 2/i);
  });

  it('accumulates disclosures cleanly via additive_union across global -> eu -> UK -> app', () => {
    const ukApp = resolveAllForContext(registry, baseline.rules, {
      country: 'UK',
      channel: 'app',
    });
    assert.deepEqual(ukApp.by_key['operations.compliance.disclosures']!.value, [
      'terms_of_service',
      'privacy_notice',
      'gdpr_right_to_erasure',
      'uk_consumer_rights_2015',
      'app_tracking_transparency',
    ]);
  });

  it('projects DomainConsumerContract without leaking internal rule/node IDs', () => {
    const ukSnap = resolveAllForContext(registry, baseline.rules, {
      country: 'UK',
      channel: 'web',
    });
    const tradeDto = projectToDomainConsumer(ukSnap, 'trade');
    assert.equal(tradeDto.domain, 'trade');
    assert.equal(tradeDto.values['trade.checkout.currency'], 'GBP');
    assert.equal(tradeDto.values['operations.compliance.disclosures'], undefined);

    const fundsDto = projectToDomainConsumer(ukSnap, 'funds');
    assert.equal(fundsDto.domain, 'funds');
    assert.deepEqual(fundsDto.values['funds.payment.allowed_methods'], ['card', 'apple_pay', 'paypal']);

    const serialized = JSON.stringify({ tradeDto, fundsDto });
    assert.equal(serialized.includes('rule-uk-payments-subtract-sepa'), false);
    assert.equal(serialized.includes('rule-eu-payments'), false);
  });
});
