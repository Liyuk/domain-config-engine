import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  GovernanceError,
  RELEASE_STATES,
  ReleaseGovernanceEngine,
  createDemoRegistry,
  evaluateOfrepBulk,
  evaluateOfrepKey,
  getDemoScenario,
} from '../src/index.ts';

describe('10-State Release Governance & OpenFeature/OFREP Bridge', () => {
  const registry = createDemoRegistry();
  const baseline = getDemoScenario('baseline');

  it('covers all 10 defined states in RELEASE_STATES', () => {
    assert.equal(RELEASE_STATES.length, 10);
    assert.deepEqual(RELEASE_STATES, [
      'Draft',
      'Validating',
      'PendingReview',
      'Scheduled',
      'Canary',
      'Active',
      'Deprecated',
      'Archived',
      'Rejected',
      'RolledBack',
    ]);
  });

  it('enforces 2-person distinct approval and blocks autonomous AI agent approvals', () => {
    const gov = new ReleaseGovernanceEngine(registry, {
      title: baseline.title,
      rules: baseline.rules,
    });
    const rollout = getDemoScenario('uk_bnpl_rollout');
    const draft = gov.createDraft('Agent Proposed Rollout', rollout.rules, {
      id: 'agent-assistant',
      type: 'agent',
      role: 'agent',
    });
    assert.equal(draft.state, 'Draft');

    const pending = gov.submitAndValidate(draft.release_id, {
      id: 'engineer.li',
      type: 'human',
      role: 'domain_owner',
      domain: 'commerce',
    });
    assert.equal(pending.state, 'PendingReview');
    assert.equal(pending.requires_two_person_approval, true);

    // AI agent cannot approve
    assert.throws(
      () =>
        gov.approve(draft.release_id, {
          id: 'agent-assistant',
          type: 'agent',
          role: 'agent',
        }),
      (err: unknown) => err instanceof GovernanceError && err.code === 'AGENT_APPROVAL_FORBIDDEN',
    );

    // First approval stays in PendingReview
    const halfApproved = gov.approve(draft.release_id, {
      id: 'alice.commerce',
      type: 'human',
      role: 'domain_owner',
      domain: 'commerce',
    });
    assert.equal(halfApproved.state, 'PendingReview');

    // Same person cannot fulfill second role
    assert.throws(
      () =>
        gov.approve(draft.release_id, {
          id: 'alice.commerce',
          type: 'human',
          role: 'regional_lead',
          region: 'eu',
        }),
      (err: unknown) => err instanceof GovernanceError && err.code === 'TWO_PERSON_SAME_ACTOR',
    );

    // Distinct second approver advances to Scheduled
    const scheduled = gov.approve(draft.release_id, {
      id: 'claire.eu',
      type: 'human',
      role: 'regional_lead',
      region: 'eu',
    });
    assert.equal(scheduled.state, 'Scheduled');
  });

  it('auto-rejects silent 200-OK broken proposal during Validating and allows Draft revision', () => {
    const gov = new ReleaseGovernanceEngine(registry, {
      title: baseline.title,
      rules: baseline.rules,
    });
    const silent = getDemoScenario('silent_200');
    const draft = gov.createDraft('Broken Card', silent.rules, {
      id: 'web.pm',
      type: 'human',
      role: 'domain_owner',
      domain: 'commerce',
    });

    const rejected = gov.submitAndValidate(draft.release_id, {
      id: 'web.pm',
      type: 'human',
      role: 'domain_owner',
      domain: 'commerce',
    });
    assert.equal(rejected.state, 'Rejected');
    assert.match(rejected.rejection_reason ?? '', /DCE_SILENT_200_CONTRACT_DROP/);

    const revised = gov.revise(
      draft.release_id,
      getDemoScenario('uk_bnpl_rollout').rules,
      { id: 'web.pm', type: 'human', role: 'domain_owner', domain: 'commerce' },
    );
    assert.equal(revised.state, 'Draft');
  });

  it('triggers instant snapshot rollback on Canary HTTP-200 silent failure and supports full archive lifecycle', () => {
    const gov = new ReleaseGovernanceEngine(registry, {
      release_id: 'REL-0000',
      title: baseline.title,
      rules: baseline.rules,
    });
    const baselineHash = gov.getActiveSnapshot()!.snapshot_hash;

    const rollout = getDemoScenario('uk_bnpl_rollout');
    const r1 = gov.createDraft('Rollout 1', rollout.rules, {
      id: 'eng',
      type: 'human',
      role: 'domain_owner',
      domain: 'commerce',
    });
    gov.submitAndValidate(r1.release_id, {
      id: 'eng',
      type: 'human',
      role: 'domain_owner',
      domain: 'commerce',
    });
    gov.approve(r1.release_id, {
      id: 'alice.commerce',
      type: 'human',
      role: 'domain_owner',
      domain: 'commerce',
    });
    gov.approve(r1.release_id, {
      id: 'claire.eu',
      type: 'human',
      role: 'regional_lead',
      region: 'eu',
    });
    gov.rolloutCanary(r1.release_id, { id: 'sre', type: 'human', role: 'operator' }, 10);

    // Canary fails on HTTP 200 silent price drops despite tiny 5xx
    const rolledBack = gov.evaluateCanary(
      r1.release_id,
      { id: 'sre', type: 'human', role: 'operator' },
      {
        http_5xx_rate: 0.0002,
        silent_200_price_drops: 17,
        attribution_drop_pct: 0.5,
        entitlement_mismatches: 0,
        canary_traffic_pct: 10,
      },
    );
    assert.equal(rolledBack.state, 'RolledBack');
    assert.equal(gov.getActiveSnapshot()!.snapshot_hash, baselineHash);

    // Now pass canary and deprecate previous baseline -> Archive
    const r2 = gov.createDraft('Rollout 2', rollout.rules, {
      id: 'eng',
      type: 'human',
      role: 'domain_owner',
      domain: 'commerce',
    });
    gov.submitAndValidate(r2.release_id, {
      id: 'eng',
      type: 'human',
      role: 'domain_owner',
      domain: 'commerce',
    });
    gov.approve(r2.release_id, {
      id: 'alice.commerce',
      type: 'human',
      role: 'domain_owner',
      domain: 'commerce',
    });
    gov.approve(r2.release_id, {
      id: 'claire.eu',
      type: 'human',
      role: 'regional_lead',
      region: 'eu',
    });
    gov.rolloutCanary(r2.release_id, { id: 'sre', type: 'human', role: 'operator' }, 10);
    const active = gov.evaluateCanary(
      r2.release_id,
      { id: 'sre', type: 'human', role: 'operator' },
      {
        http_5xx_rate: 0.0002,
        silent_200_price_drops: 0,
        attribution_drop_pct: 0.0,
        entitlement_mismatches: 0,
        canary_traffic_pct: 10,
      },
    );
    assert.equal(active.state, 'Active');
    assert.equal(gov.getRelease('REL-0000').state, 'Deprecated');

    const archived = gov.archive('REL-0000', {
      id: 'sre',
      type: 'human',
      role: 'operator',
    });
    assert.equal(archived.state, 'Archived');
  });

  it('exports OpenFeature / OFREP v1 payloads cleanly without internal rule IDs', () => {
    const single = evaluateOfrepKey(
      registry,
      baseline.rules,
      'commerce.payment.allowed_methods',
      { country: 'UK', channel: 'web' },
    );
    assert.equal(single.reason, 'TARGETING_MATCH');
    assert.deepEqual(single.value, ['card', 'apple_pay', 'paypal']);
    assert.ok(single.variant.startsWith('country:UK#'));

    const bulk = evaluateOfrepBulk(registry, baseline.rules, {
      country: 'JP',
      channel: 'app',
    });
    assert.equal(bulk.spec, 'ofrep-v1');
    assert.equal(bulk.flags.length, registry.all().length);
    assert.equal(JSON.stringify(bulk).includes('rule-jp-currency'), false);
  });
});
