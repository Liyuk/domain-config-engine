import { computeBlastRadiusDiff } from '../diff/blast-radius.ts';
import { lintConfiguration } from '../guardrails/linter.ts';
import { LayerRegistry } from '../layers/registry.ts';
import type {
  BlastRadiusMatrixDiff,
  CanaryMetrics,
  ConfigRule,
  ConfigSnapshot,
  ReleaseActor,
  ReleaseRecord,
  ReleaseState,
  RiskTier,
} from '../types.ts';
import { hashObject } from '../utils/hash.ts';

export class GovernanceError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'GovernanceError';
    this.code = code;
  }
}

export const RELEASE_STATES: readonly ReleaseState[] = [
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
];

export const ALLOWED_TRANSITIONS: Record<ReleaseState, readonly ReleaseState[]> = {
  Draft: ['Validating'],
  Validating: ['PendingReview', 'Rejected'],
  PendingReview: ['Scheduled', 'Rejected'],
  Scheduled: ['Canary'],
  Canary: ['Active', 'RolledBack'],
  Active: ['Deprecated', 'RolledBack'],
  Deprecated: ['Archived'],
  Archived: [],
  Rejected: ['Draft'],
  RolledBack: ['Draft'],
};

export interface CanaryThresholds {
  max_http_5xx_rate: number;
  max_silent_200_price_drops: number;
  max_attribution_drop_pct: number;
  max_entitlement_mismatches: number;
}

export const DEFAULT_CANARY_THRESHOLDS: CanaryThresholds = {
  max_http_5xx_rate: 0.005,
  max_silent_200_price_drops: 0,
  max_attribution_drop_pct: 2.0,
  max_entitlement_mismatches: 0,
};

function highestRiskFromDiff(
  registry: LayerRegistry,
  rules: readonly ConfigRule[],
  diff: BlastRadiusMatrixDiff,
): RiskTier {
  const rank: Record<RiskTier, number> = {
    low: 1,
    medium: 2,
    high: 3,
    critical: 4,
  };
  let highest: RiskTier = 'low';
  if (diff.critical_cells_touched > 0) return 'critical';
  if (diff.high_cells_touched > 0) highest = 'high';

  for (const rule of rules) {
    const schema = registry.get(rule.key);
    if (schema?.risk_tier && rank[schema.risk_tier] > rank[highest]) {
      highest = schema.risk_tier;
    }
  }
  return highest;
}

function assertTransition(from: ReleaseState, to: ReleaseState): void {
  if (!ALLOWED_TRANSITIONS[from].includes(to)) {
    throw new GovernanceError(
      'INVALID_STATE_TRANSITION',
      `Transition "${from} -> ${to}" is prohibited. Allowed from ${from}: [${ALLOWED_TRANSITIONS[from].join(', ') || 'none'}].`,
    );
  }
}

function assertHumanActor(actor: ReleaseActor, action: string): void {
  if (actor.type === 'agent' || actor.role === 'agent') {
    throw new GovernanceError(
      'AGENT_APPROVAL_FORBIDDEN',
      `AI agents cannot execute governance action "${action}". Agents are restricted to read-only checks and Draft proposals.`,
    );
  }
}

export class ReleaseGovernanceEngine {
  private readonly registry: LayerRegistry;
  private readonly snapshots = new Map<string, ConfigSnapshot>();
  private readonly releases = new Map<string, ReleaseRecord>();
  private activeSnapshotHash: string | null = null;
  private activeReleaseId: string | null = null;
  private sequence = 0;

  constructor(
    registry: LayerRegistry,
    initialBaseline?: { release_id?: string; title?: string; rules: ConfigRule[] },
  ) {
    this.registry = registry;
    if (initialBaseline) {
      const snapHash = hashObject(initialBaseline.rules);
      this.snapshots.set(snapHash, {
        snapshot_hash: snapHash,
        label: initialBaseline.title ?? 'Baseline Active Snapshot',
        created_at: '2026-12-14T00:00:00Z',
        rules: structuredClone(initialBaseline.rules),
      });
      const id = initialBaseline.release_id ?? 'REL-BASELINE-000';
      this.releases.set(id, {
        release_id: id,
        title: initialBaseline.title ?? 'Baseline Governed Snapshot',
        state: 'Active',
        risk_tier: 'critical',
        requires_two_person_approval: true,
        snapshot_hash: snapHash,
        previous_active_snapshot_hash: null,
        rules: structuredClone(initialBaseline.rules),
        approvals: {
          domain_owner: {
            actor_id: 'alice.commerce',
            domain: 'commerce',
            at: '2026-12-14T00:00:00Z',
          },
          regional_lead: {
            actor_id: 'kenji.apac',
            region: 'apac',
            at: '2026-12-14T00:00:00Z',
          },
        },
        audit_trail: [
          {
            timestamp: '2026-12-14T00:00:00Z',
            from: null,
            to: 'Active',
            actor_id: 'alice.commerce',
            actor_type: 'human',
            actor_role: 'domain_owner',
            note: 'Seeded initial verified active snapshot',
          },
        ],
      });
      this.activeSnapshotHash = snapHash;
      this.activeReleaseId = id;
    }
  }

  getActiveSnapshot(): ConfigSnapshot | null {
    if (!this.activeSnapshotHash) return null;
    return this.snapshots.get(this.activeSnapshotHash) ?? null;
  }

  getRelease(releaseId: string): ReleaseRecord {
    const found = this.releases.get(releaseId);
    if (!found) {
      throw new GovernanceError(
        'RELEASE_NOT_FOUND',
        `Release "${releaseId}" not found.`,
      );
    }
    return found;
  }

  listReleases(): ReleaseRecord[] {
    return Array.from(this.releases.values());
  }

  createDraft(
    title: string,
    proposedRules: readonly ConfigRule[],
    actor: ReleaseActor,
    timestamp = new Date().toISOString(),
  ): ReleaseRecord {
    this.sequence++;
    const releaseId = `REL-${String(this.sequence).padStart(4, '0')}`;
    const rulesCopy = structuredClone(proposedRules) as ConfigRule[];
    const snapshotHash = hashObject(rulesCopy);

    this.snapshots.set(snapshotHash, {
      snapshot_hash: snapshotHash,
      label: title,
      created_at: timestamp,
      rules: rulesCopy,
    });

    const baselineRules = this.getActiveSnapshot()?.rules ?? [];
    const diff = computeBlastRadiusDiff(this.registry, baselineRules, rulesCopy);
    const riskTier = highestRiskFromDiff(this.registry, rulesCopy, diff);

    const record: ReleaseRecord = {
      release_id: releaseId,
      title,
      state: 'Draft',
      risk_tier: riskTier,
      requires_two_person_approval: riskTier === 'high' || riskTier === 'critical',
      snapshot_hash: snapshotHash,
      previous_active_snapshot_hash: this.activeSnapshotHash,
      rules: rulesCopy,
      blast_radius: diff,
      approvals: {},
      audit_trail: [
        {
          timestamp,
          from: null,
          to: 'Draft',
          actor_id: actor.id,
          actor_type: actor.type,
          actor_role: actor.role,
          note:
            actor.type === 'agent'
              ? 'Agent submitted Draft proposal (human review required)'
              : 'Author created Draft release',
        },
      ],
    };

    this.releases.set(releaseId, record);
    return record;
  }

  submitAndValidate(
    releaseId: string,
    actor: ReleaseActor,
    timestamp = new Date().toISOString(),
  ): ReleaseRecord {
    const record = this.getRelease(releaseId);
    assertTransition(record.state, 'Validating');

    record.audit_trail.push({
      timestamp,
      from: record.state,
      to: 'Validating',
      actor_id: actor.id,
      actor_type: actor.type,
      actor_role: actor.role,
      note: 'Entered automated static boundary linter & silent-200 verification',
    });
    record.state = 'Validating';

    const lintReport = lintConfiguration(this.registry, record.rules);
    const baselineRules = this.getActiveSnapshot()?.rules ?? [];
    const diff = computeBlastRadiusDiff(this.registry, baselineRules, record.rules);

    record.lint_report = lintReport;
    record.blast_radius = diff;
    record.risk_tier = highestRiskFromDiff(this.registry, record.rules, diff);
    record.requires_two_person_approval =
      record.risk_tier === 'high' || record.risk_tier === 'critical';

    if (!lintReport.passed) {
      assertTransition('Validating', 'Rejected');
      const firstError = lintReport.diagnostics.find((d) => d.severity === 'error');
      const reason = firstError
        ? `${firstError.code}: ${firstError.message}`
        : `Failed boundary linter with ${lintReport.error_count} error(s)`;
      record.state = 'Rejected';
      record.rejection_reason = reason;
      record.audit_trail.push({
        timestamp,
        from: 'Validating',
        to: 'Rejected',
        actor_id: 'system.linter',
        actor_type: 'human',
        actor_role: 'operator',
        note: reason,
      });
      return record;
    }

    assertTransition('Validating', 'PendingReview');
    record.state = 'PendingReview';
    record.audit_trail.push({
      timestamp,
      from: 'Validating',
      to: 'PendingReview',
      actor_id: 'system.linter',
      actor_type: 'human',
      actor_role: 'operator',
      note: `Lint passed (${diff.changed_cells} matrix cells impacted, risk=${record.risk_tier})`,
    });
    return record;
  }

  approve(
    releaseId: string,
    actor: ReleaseActor,
    timestamp = new Date().toISOString(),
  ): ReleaseRecord {
    assertHumanActor(actor, 'approve');
    const record = this.getRelease(releaseId);
    if (record.state !== 'PendingReview') {
      throw new GovernanceError(
        'INVALID_STATE_TRANSITION',
        `Cannot approve release "${releaseId}" in state "${record.state}". Must be "PendingReview".`,
      );
    }

    if (actor.role === 'domain_owner') {
      if (
        record.approvals.regional_lead &&
        record.approvals.regional_lead.actor_id === actor.id
      ) {
        throw new GovernanceError(
          'TWO_PERSON_SAME_ACTOR',
          `Two-person approval requires distinct domain_owner and regional_lead (got "${actor.id}" twice).`,
        );
      }
      record.approvals.domain_owner = {
        actor_id: actor.id,
        ...(actor.domain ? { domain: actor.domain } : {}),
        at: timestamp,
      };
    } else if (actor.role === 'regional_lead') {
      if (
        record.approvals.domain_owner &&
        record.approvals.domain_owner.actor_id === actor.id
      ) {
        throw new GovernanceError(
          'TWO_PERSON_SAME_ACTOR',
          `Two-person approval requires distinct domain_owner and regional_lead (got "${actor.id}" twice).`,
        );
      }
      record.approvals.regional_lead = {
        actor_id: actor.id,
        ...(actor.region ? { region: actor.region } : {}),
        at: timestamp,
      };
    } else {
      // Operator approval only works for low-risk single-person approval
      if (record.requires_two_person_approval) {
        throw new GovernanceError(
          'TWO_PERSON_ROLE_REQUIRED',
          `High/critical release "${releaseId}" requires explicit domain_owner and regional_lead approvals.`,
        );
      }
      record.approvals.domain_owner = {
        actor_id: actor.id,
        at: timestamp,
      };
    }

    const readyToSchedule = record.requires_two_person_approval
      ? Boolean(record.approvals.domain_owner && record.approvals.regional_lead)
      : Boolean(record.approvals.domain_owner || record.approvals.regional_lead);

    if (readyToSchedule) {
      assertTransition('PendingReview', 'Scheduled');
      record.state = 'Scheduled';
      record.audit_trail.push({
        timestamp,
        from: 'PendingReview',
        to: 'Scheduled',
        actor_id: actor.id,
        actor_type: actor.type,
        actor_role: actor.role,
        note: record.requires_two_person_approval
          ? `Two-person approval satisfied (${record.approvals.domain_owner!.actor_id} + ${record.approvals.regional_lead!.actor_id})`
          : `Single-owner low-risk approval granted by ${actor.id}`,
      });
    } else {
      record.audit_trail.push({
        timestamp,
        from: 'PendingReview',
        to: 'PendingReview',
        actor_id: actor.id,
        actor_type: actor.type,
        actor_role: actor.role,
        note: `Recorded ${actor.role} approval; awaiting second distinct sign-off`,
      });
    }

    return record;
  }

  reject(
    releaseId: string,
    actor: ReleaseActor,
    reason: string,
    timestamp = new Date().toISOString(),
  ): ReleaseRecord {
    assertHumanActor(actor, 'reject');
    const record = this.getRelease(releaseId);
    assertTransition(record.state, 'Rejected');
    const from = record.state;
    record.state = 'Rejected';
    record.rejection_reason = reason;
    record.audit_trail.push({
      timestamp,
      from,
      to: 'Rejected',
      actor_id: actor.id,
      actor_type: actor.type,
      actor_role: actor.role,
      note: reason,
    });
    return record;
  }

  rolloutCanary(
    releaseId: string,
    actor: ReleaseActor,
    canaryPct = 10,
    timestamp = new Date().toISOString(),
  ): ReleaseRecord {
    assertHumanActor(actor, 'rolloutCanary');
    const record = this.getRelease(releaseId);
    assertTransition(record.state, 'Canary');
    record.state = 'Canary';
    record.canary_metrics = {
      http_5xx_rate: 0.0005,
      silent_200_price_drops: 0,
      attribution_drop_pct: 0.1,
      entitlement_mismatches: 0,
      canary_traffic_pct: canaryPct,
    };
    record.audit_trail.push({
      timestamp,
      from: 'Scheduled',
      to: 'Canary',
      actor_id: actor.id,
      actor_type: actor.type,
      actor_role: actor.role,
      note: `Started canary rollout at ${canaryPct}% traffic (snapshot ${record.snapshot_hash.slice(0, 12)})`,
    });
    return record;
  }

  evaluateCanary(
    releaseId: string,
    actor: ReleaseActor,
    metrics: CanaryMetrics,
    thresholds: CanaryThresholds = DEFAULT_CANARY_THRESHOLDS,
    timestamp = new Date().toISOString(),
  ): ReleaseRecord {
    assertHumanActor(actor, 'evaluateCanary');
    const record = this.getRelease(releaseId);
    if (record.state !== 'Canary') {
      throw new GovernanceError(
        'INVALID_STATE_TRANSITION',
        `Cannot evaluate canary for "${releaseId}" in state "${record.state}".`,
      );
    }
    record.canary_metrics = { ...metrics };

    const breaches: string[] = [];
    if (metrics.http_5xx_rate > thresholds.max_http_5xx_rate) {
      breaches.push(
        `http_5xx_rate=${metrics.http_5xx_rate} > ${thresholds.max_http_5xx_rate}`,
      );
    }
    if (metrics.silent_200_price_drops > thresholds.max_silent_200_price_drops) {
      breaches.push(
        `silent_200_price_drops=${metrics.silent_200_price_drops} > ${thresholds.max_silent_200_price_drops}`,
      );
    }
    if (metrics.attribution_drop_pct > thresholds.max_attribution_drop_pct) {
      breaches.push(
        `attribution_drop_pct=${metrics.attribution_drop_pct}% > ${thresholds.max_attribution_drop_pct}%`,
      );
    }
    if (metrics.entitlement_mismatches > thresholds.max_entitlement_mismatches) {
      breaches.push(
        `entitlement_mismatches=${metrics.entitlement_mismatches} > ${thresholds.max_entitlement_mismatches}`,
      );
    }

    if (breaches.length > 0) {
      return this.rollback(
        releaseId,
        actor,
        `Canary guardrail breach: ${breaches.join('; ')}`,
        timestamp,
      );
    }

    assertTransition('Canary', 'Active');
    if (this.activeReleaseId && this.activeReleaseId !== releaseId) {
      const prev = this.releases.get(this.activeReleaseId);
      if (prev && prev.state === 'Active') {
        prev.state = 'Deprecated';
        prev.audit_trail.push({
          timestamp,
          from: 'Active',
          to: 'Deprecated',
          actor_id: actor.id,
          actor_type: actor.type,
          actor_role: actor.role,
          note: `Superseded by ${releaseId}`,
        });
      }
    }

    record.previous_active_snapshot_hash = this.activeSnapshotHash;
    record.state = 'Active';
    this.activeSnapshotHash = record.snapshot_hash;
    this.activeReleaseId = releaseId;

    record.audit_trail.push({
      timestamp,
      from: 'Canary',
      to: 'Active',
      actor_id: actor.id,
      actor_type: actor.type,
      actor_role: actor.role,
      note: `Canary guardrails passed (0 silent-200 drops, 5xx=${metrics.http_5xx_rate}); promoted to Active`,
    });

    return record;
  }

  rollback(
    releaseId: string,
    actor: ReleaseActor,
    reason: string,
    timestamp = new Date().toISOString(),
  ): ReleaseRecord {
    assertHumanActor(actor, 'rollback');
    const started = performance.now();
    const record = this.getRelease(releaseId);
    assertTransition(record.state, 'RolledBack');
    const from = record.state;

    // Restore previous immutable snapshot deterministically
    if (record.previous_active_snapshot_hash) {
      const priorSnap = this.snapshots.get(record.previous_active_snapshot_hash);
      if (!priorSnap) {
        throw new GovernanceError(
          'SNAPSHOT_MISSING',
          `Cannot rollback: immutable snapshot "${record.previous_active_snapshot_hash}" missing.`,
        );
      }
      this.activeSnapshotHash = priorSnap.snapshot_hash;
    }

    if (this.activeReleaseId === releaseId) {
      // Re-activate prior deprecated release if present
      const priorRelease = Array.from(this.releases.values()).find(
        (r) => r.snapshot_hash === record.previous_active_snapshot_hash,
      );
      if (priorRelease) {
        priorRelease.state = 'Active';
        this.activeReleaseId = priorRelease.release_id;
      }
    }

    record.state = 'RolledBack';
    record.rollback_mttr_ms = Math.max(1, Math.round(performance.now() - started));
    record.audit_trail.push({
      timestamp,
      from,
      to: 'RolledBack',
      actor_id: actor.id,
      actor_type: actor.type,
      actor_role: actor.role,
      note: `${reason} — restored immutable snapshot ${this.activeSnapshotHash?.slice(0, 12) ?? 'none'} in ${record.rollback_mttr_ms}ms`,
    });

    return record;
  }

  archive(
    releaseId: string,
    actor: ReleaseActor,
    timestamp = new Date().toISOString(),
  ): ReleaseRecord {
    assertHumanActor(actor, 'archive');
    const record = this.getRelease(releaseId);
    assertTransition(record.state, 'Archived');
    record.state = 'Archived';
    record.audit_trail.push({
      timestamp,
      from: 'Deprecated',
      to: 'Archived',
      actor_id: actor.id,
      actor_type: actor.type,
      actor_role: actor.role,
      note: 'Decommissioned and archived zero-hit snapshot',
    });
    return record;
  }

  revise(
    releaseId: string,
    newRules: readonly ConfigRule[],
    actor: ReleaseActor,
    timestamp = new Date().toISOString(),
  ): ReleaseRecord {
    const record = this.getRelease(releaseId);
    assertTransition(record.state, 'Draft');
    const from = record.state;
    const rulesCopy = structuredClone(newRules) as ConfigRule[];
    const snapshotHash = hashObject(rulesCopy);
    this.snapshots.set(snapshotHash, {
      snapshot_hash: snapshotHash,
      label: `${record.title} (revised)`,
      created_at: timestamp,
      rules: rulesCopy,
    });

    record.state = 'Draft';
    record.rules = rulesCopy;
    record.snapshot_hash = snapshotHash;
    record.approvals = {};
    record.rejection_reason = undefined;
    record.audit_trail.push({
      timestamp,
      from,
      to: 'Draft',
      actor_id: actor.id,
      actor_type: actor.type,
      actor_role: actor.role,
      note: 'Reopened in Draft with revised rule set',
    });
    return record;
  }
}
