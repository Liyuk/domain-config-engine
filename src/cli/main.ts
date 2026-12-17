import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateOfrepBulk, evaluateOfrepKey } from '../adapters/ofrep.ts';
import {
  createDemoRegistry,
  getDemoScenario,
  type DemoScenarioId,
} from '../demo/dataset.ts';
import { computeBlastRadiusDiff } from '../diff/blast-radius.ts';
import {
  detectSharedCorePromotions,
  lintConfiguration,
  promoteSharedCore,
} from '../guardrails/linter.ts';
import { ReleaseGovernanceEngine } from '../release/state-machine.ts';
import {
  projectToDomainConsumer,
  resolveAllForContext,
} from '../resolver/engine.ts';
import type {
  CampaignStage,
  ChannelCode,
  ConfigRule,
  CountryCode,
  DomainName,
  IndustryCode,
  UserStateCode,
} from '../types.ts';
import { startMcpStdioServer } from './mcp.ts';

function getFlag(args: string[], name: string): string | undefined {
  const idx = args.indexOf(name);
  if (idx !== -1 && idx + 1 < args.length) {
    return args[idx + 1];
  }
  const eq = args.find((a) => a.startsWith(`${name}=`));
  return eq ? eq.slice(name.length + 1) : undefined;
}

function hasFlag(args: string[], name: string): boolean {
  return args.includes(name);
}

function loadRulesFromOption(
  filePath: string | undefined,
  scenarioId: DemoScenarioId,
): ConfigRule[] {
  if (filePath) {
    const raw = JSON.parse(readFileSync(filePath, 'utf8')) as
      | ConfigRule[]
      | { rules: ConfigRule[] };
    return Array.isArray(raw) ? raw : raw.rules;
  }
  return getDemoScenario(scenarioId).rules;
}

function printHelp(): void {
  process.stdout.write(`domain-config-engine (dce) v2.0.0
4-domain (trade/marketing/funds/commission) config engine with immutable pipeline contracts, cross-domain coupling linter, 10-state governance & OFREP bridge.

Usage:
  dce resolve [--country US|UK|JP|ID|SG] [--channel app|web] [--industry retail|digital_goods|b2b]
              [--user-state anonymous|member|vip] [--campaign-stage baseline|flash_sale|holiday]
              [--scenario baseline|uk_payment_narrowing|silent_200|shadow_tx|cross_domain|double_bleed|payout_before_settlement|clawback_unprotected]
              [--key <key>] [--contract <domain>] [--explain] [--json]
  dce lint [--file <rules.json>] [--scenario <id>] [--strict] [--json]
  dce diff [--scenario <id>] [--patch <rules.json>] [--json]
  dce promote [--file <rules.json>] [--key <key>] [--json]
  dce release [--scenario <id>] [--canary-fail] [--json]
  dce ofrep-export [--country UK] [--channel web] [--key <key>] [--out <file>] [--json]
  dce build-demo
  dce --mcp
`);
}

export function runCli(argv: string[]): number {
  if (argv.includes('--mcp')) {
    startMcpStdioServer();
    return 0;
  }

  const command = argv[0];
  if (!command || command === '--help' || command === '-h') {
    printHelp();
    return 0;
  }

  const args = argv.slice(1);
  const jsonOutput = hasFlag(args, '--json');
  const scenarioId = (getFlag(args, '--scenario') as DemoScenarioId) ?? 'baseline';
  const registry = createDemoRegistry();

  switch (command) {
    case 'resolve': {
      const country =
        (getFlag(args, '--country')?.toUpperCase() as Exclude<CountryCode, 'GLOBAL'>) ??
        'UK';
      const channel = (getFlag(args, '--channel') as ChannelCode) ?? 'web';
      const industry = (getFlag(args, '--industry') as IndustryCode) ?? 'retail';
      const user_state =
        (getFlag(args, '--user-state') as UserStateCode) ?? 'anonymous';
      const campaign_stage =
        (getFlag(args, '--campaign-stage') as CampaignStage) ?? 'baseline';
      const keyFilter = getFlag(args, '--key');
      const contractDomain = getFlag(args, '--contract') as DomainName | undefined;
      const explain = hasFlag(args, '--explain');

      const rules = loadRulesFromOption(getFlag(args, '--file'), scenarioId);
      const snapshot = resolveAllForContext(registry, rules, {
        country,
        channel,
        industry,
        user_state,
        campaign_stage,
      });

      if (contractDomain) {
        const contract = projectToDomainConsumer(snapshot, contractDomain);
        process.stdout.write(`${JSON.stringify(contract, null, 2)}\n`);
        return 0;
      }

      const cells = keyFilter
        ? snapshot.cells.filter((c) => c.key === keyFilter)
        : snapshot.cells;

      if (jsonOutput || explain) {
        process.stdout.write(
          `${JSON.stringify(
            {
              runtime_context: snapshot.runtime_context,
              cells,
            },
            null,
            2,
          )}\n`,
        );
        return 0;
      }

      process.stdout.write(
        `RuntimeContext: ${snapshot.runtime_context.region}/${snapshot.runtime_context.country} · ${snapshot.runtime_context.industry} · ${snapshot.runtime_context.channel} (${snapshot.runtime_context.context_hash.slice(0, 12)})\n`,
      );
      for (const cell of cells) {
        const lockNote = cell.sourceProvenance.lock_reason
          ? ` [LOCKED: ${cell.sourceProvenance.lock_reason}]`
          : '';
        process.stdout.write(
          `  [${cell.layer} | ${cell.owning_domain} | ${cell.merge_strategy}] ${cell.key} = ${JSON.stringify(cell.value)} <- ${cell.sourceProvenance.winning_scope_label}${lockNote}\n`,
        );
      }
      return 0;
    }

    case 'lint': {
      const rules = loadRulesFromOption(getFlag(args, '--file'), scenarioId);
      const report = lintConfiguration(registry, rules);

      if (jsonOutput) {
        process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
      } else {
        process.stdout.write(
          `Lint ${report.passed ? 'PASSED' : 'FAILED'}: ${report.error_count} error(s), ${report.warning_count} warning(s), max explanation cost=${report.scorecard.max_explanation_cost}/20, shared-core candidates=${report.promotion_candidates.length}\n`,
        );
        for (const diag of report.diagnostics) {
          process.stdout.write(
            `  [${diag.severity.toUpperCase()}] ${diag.code} (${diag.key}): ${diag.message}\n`,
          );
        }
      }

      if (!report.passed || (hasFlag(args, '--strict') && report.warning_count > 0)) {
        return 1;
      }
      return 0;
    }

    case 'diff': {
      const baseline = getDemoScenario('baseline');
      const proposedRules = loadRulesFromOption(
        getFlag(args, '--patch'),
        scenarioId === 'baseline' ? 'uk_payment_narrowing' : scenarioId,
      );
      const diff = computeBlastRadiusDiff(registry, baseline.rules, proposedRules);

      if (jsonOutput) {
        process.stdout.write(`${JSON.stringify(diff, null, 2)}\n`);
        return 0;
      }

      process.stdout.write(
        `Blast-Radius Diff: ${diff.changed_cells}/${diff.total_cells} matrix cells touched (critical=${diff.critical_cells_touched}, high=${diff.high_cells_touched}, silent200=${diff.silent_200_count})\n`,
      );
      for (const cell of diff.cells.filter((c) => c.changed)) {
        process.stdout.write(
          `  ${cell.context.country}/${cell.context.industry}/${cell.context.channel} [${cell.highest_risk_tier}]: ${cell.key_diffs.map((k) => k.key).join(', ')}${cell.silent_200_errors.length > 0 ? ` | SILENT_200: ${cell.silent_200_errors.join('; ')}` : ''}\n`,
        );
      }
      return 0;
    }

    case 'promote': {
      const rules = loadRulesFromOption(getFlag(args, '--file'), scenarioId);
      const key = getFlag(args, '--key');
      const candidates = detectSharedCorePromotions(registry, rules);

      if (key) {
        const result = promoteSharedCore(registry, rules, key);
        process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
        return result.promoted ? 0 : 1;
      }

      if (jsonOutput) {
        process.stdout.write(`${JSON.stringify(candidates, null, 2)}\n`);
      } else {
        process.stdout.write(
          `Shared-Core Promotion Candidates (>= 3 stabilized markets): ${candidates.length}\n`,
        );
        for (const c of candidates) {
          process.stdout.write(
            `  - ${c.key} = ${JSON.stringify(c.value)} across [${c.matching_markets.join(', ')}] -> ${c.recommended_target_scope}\n`,
          );
        }
      }
      return 0;
    }

    case 'release': {
      const baseline = getDemoScenario('baseline');
      const targetScenario = getDemoScenario(
        scenarioId === 'baseline' ? 'uk_bnpl_rollout' : scenarioId,
      );
      const gov = new ReleaseGovernanceEngine(registry, {
        title: baseline.title,
        rules: baseline.rules,
      });

      const draft = gov.createDraft(targetScenario.title, targetScenario.rules, {
        id: 'engineer.li',
        type: 'human',
        role: 'domain_owner',
        domain: 'commerce',
      });
      const validated = gov.submitAndValidate(draft.release_id, {
        id: 'engineer.li',
        type: 'human',
        role: 'domain_owner',
        domain: 'commerce',
      });

      if (validated.state === 'PendingReview') {
        gov.approve(draft.release_id, {
          id: 'alice.commerce',
          type: 'human',
          role: 'domain_owner',
          domain: 'commerce',
        });
        if (validated.requires_two_person_approval) {
          gov.approve(draft.release_id, {
            id: 'claire.eu',
            type: 'human',
            role: 'regional_lead',
            region: 'eu',
          });
        }
        gov.rolloutCanary(
          draft.release_id,
          { id: 'sre.oncall', type: 'human', role: 'operator' },
          10,
        );
        const canaryFail = hasFlag(args, '--canary-fail');
        gov.evaluateCanary(
          draft.release_id,
          { id: 'sre.oncall', type: 'human', role: 'operator' },
          canaryFail
            ? {
                http_5xx_rate: 0.0004,
                silent_200_price_drops: 17,
                attribution_drop_pct: 0.2,
                entitlement_mismatches: 0,
                canary_traffic_pct: 10,
              }
            : {
                http_5xx_rate: 0.0004,
                silent_200_price_drops: 0,
                attribution_drop_pct: 0.1,
                entitlement_mismatches: 0,
                canary_traffic_pct: 10,
              },
        );
      }

      const finalRecord = gov.getRelease(draft.release_id);
      if (jsonOutput) {
        process.stdout.write(`${JSON.stringify(finalRecord, null, 2)}\n`);
      } else {
        process.stdout.write(
          `Release ${finalRecord.release_id} (${finalRecord.title}) -> ${finalRecord.state} | risk=${finalRecord.risk_tier} | snapshot=${finalRecord.snapshot_hash.slice(0, 12)}\n`,
        );
        for (const ev of finalRecord.audit_trail) {
          process.stdout.write(
            `  [${ev.from ?? 'START'} -> ${ev.to}] by ${ev.actor_id} (${ev.actor_role}): ${ev.note}\n`,
          );
        }
      }
      return 0;
    }

    case 'ofrep-export': {
      const country =
        (getFlag(args, '--country')?.toUpperCase() as Exclude<CountryCode, 'GLOBAL'>) ??
        'UK';
      const channel = (getFlag(args, '--channel') as ChannelCode) ?? 'web';
      const industry = (getFlag(args, '--industry') as IndustryCode) ?? 'retail';
      const key = getFlag(args, '--key');
      const outPath = getFlag(args, '--out');
      const rules = loadRulesFromOption(getFlag(args, '--file'), scenarioId);

      const output = key
        ? evaluateOfrepKey(registry, rules, key, { country, channel, industry })
        : evaluateOfrepBulk(registry, rules, { country, channel, industry });
      const text = `${JSON.stringify(output, null, 2)}\n`;

      if (outPath) {
        writeFileSync(outPath, text, 'utf8');
        process.stdout.write(`Wrote OFREP export to ${outPath}\n`);
      } else {
        process.stdout.write(text);
      }
      return 0;
    }

    case 'build-demo': {
      const here = path.dirname(fileURLToPath(import.meta.url));
      const root = path.resolve(here, here.includes('/dist/') ? '../../..' : '../..');
      execFileSync(process.execPath, [path.join(root, 'scripts/build-demo.mjs')], {
        stdio: 'inherit',
      });
      return 0;
    }

    default:
      process.stderr.write(`Unknown command: ${command}\n`);
      printHelp();
      return 1;
  }
}

const isEntrypoint =
  process.argv[1] &&
  (process.argv[1].endsWith('main.ts') || process.argv[1].endsWith('main.js'));
if (isEntrypoint) {
  process.exitCode = runCli(process.argv.slice(2));
}
