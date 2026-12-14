import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { describe, it } from 'node:test';
import {
  LayerRegistry,
  RegistryError,
  canonicalJson,
  createDemoRegistry,
  deriveRiskTier,
  sha256Hex,
} from '../src/index.ts';

describe('SHA-256 & 4-Layer Isolated Registry', () => {
  it('pure TypeScript sha256Hex matches node:crypto bit-for-bit', () => {
    const samples = [
      '',
      'domain-config-engine',
      canonicalJson({ b: 2, a: '日本/SG', arr: [true, 42] }),
    ];
    for (const s of samples) {
      const expected = createHash('sha256').update(s, 'utf8').digest('hex');
      assert.equal(sha256Hex(s), expected);
    }
  });

  it('escalates risk_tier automatically from blast_radius', () => {
    assert.equal(deriveRiskTier('money'), 'critical');
    assert.equal(deriveRiskTier('safety'), 'critical');
    assert.equal(deriveRiskTier('privacy'), 'critical');
    assert.equal(deriveRiskTier('entitlement'), 'high');
    assert.equal(deriveRiskTier('high_traffic'), 'high');
    assert.equal(deriveRiskTier('cosmetic'), 'low');
    assert.equal(deriveRiskTier('money', 'low'), 'critical');
  });

  it('enforces 4-layer isolation contracts at registration time', () => {
    const reg = new LayerRegistry();

    assert.throws(
      () =>
        reg.register({
          key: 'commerce.bad_cap',
          owning_domain: 'commerce',
          layer: 'capability',
          merge_strategy: 'override',
          value_type: 'string',
          ttl_or_review_date: '2027-06-30',
          blast_radius: 'money',
          carrier_type: 'parameter',
          owner: 'lead',
          default_value: 'yes',
          description: 'invalid',
        }),
      (err: unknown) => err instanceof RegistryError && err.code === 'CAPABILITY_NOT_BOOLEAN',
    );

    assert.throws(
      () =>
        reg.register({
          key: 'operations.bad_orch',
          owning_domain: 'operations',
          layer: 'orchestration',
          merge_strategy: 'override',
          value_type: 'string',
          ttl_or_review_date: '2027-06-30',
          blast_radius: 'money',
          carrier_type: 'protocol_shape',
          owner: 'lead',
          default_value: 'step1',
          description: 'invalid',
        }),
      (err: unknown) =>
        err instanceof RegistryError && err.code === 'ORCHESTRATION_NOT_STAGE_LIST',
    );

    assert.throws(
      () =>
        reg.register({
          key: 'presentation.card.price_formula',
          owning_domain: 'commerce',
          layer: 'presentation',
          merge_strategy: 'override',
          value_type: 'string',
          ttl_or_review_date: '2027-06-30',
          blast_radius: 'money',
          carrier_type: 'parameter',
          owner: 'lead',
          default_value: 'p',
          description: 'invalid',
        }),
      (err: unknown) =>
        err instanceof RegistryError && err.code === 'PRESENTATION_SHADOW_TX_KEY',
    );
  });

  it('enforces domain write ACLs via assertDomainWriteAccess', () => {
    const reg = createDemoRegistry();
    assert.ok(reg.assertDomainWriteAccess('commerce', 'commerce.checkout.currency'));
    assert.throws(
      () => reg.assertDomainWriteAccess('growth', 'commerce.checkout.currency'),
      (err: unknown) => err instanceof RegistryError && err.code === 'DOMAIN_ACL_DENIED',
    );
  });
});
