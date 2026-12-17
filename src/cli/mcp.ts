import { createInterface } from 'node:readline';
import { evaluateOfrepBulk } from '../adapters/ofrep.ts';
import {
  createDemoRegistry,
  getDemoScenario,
  type DemoScenarioId,
} from '../demo/dataset.ts';
import { computeBlastRadiusDiff } from '../diff/blast-radius.ts';
import { lintConfiguration } from '../guardrails/linter.ts';
import { ReleaseGovernanceEngine } from '../release/state-machine.ts';
import { resolveAllForContext } from '../resolver/engine.ts';
import type {
  ChannelCode,
  ConfigRule,
  CountryCode,
  IndustryCode,
  UserStateCode,
} from '../types.ts';

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

const MCP_TOOLS = [
  {
    name: 'dce_resolve_context',
    description:
      'Read-only: Resolve 4-layer domain configuration and cell-level provenance for a (country, channel, industry, user_state) context.',
    inputSchema: {
      type: 'object',
      properties: {
        country: { type: 'string', enum: ['US', 'UK', 'JP', 'ID', 'SG'] },
        channel: { type: 'string', enum: ['app', 'web'] },
        industry: {
          type: 'string',
          enum: ['retail', 'digital_goods', 'b2b'],
          default: 'retail',
        },
        user_state: {
          type: 'string',
          enum: ['anonymous', 'member', 'vip'],
          default: 'anonymous',
        },
        scenario: {
          type: 'string',
          enum: [
            'baseline',
            'uk_payment_narrowing',
            'uk_bnpl_rollout',
            'silent_200',
            'shadow_tx',
            'cross_domain',
            'double_bleed',
            'payout_before_settlement',
            'clawback_unprotected',
          ],
          default: 'baseline',
        },
      },
      required: ['country', 'channel'],
    },
  },
  {
    name: 'dce_lint_rules',
    description:
      'Read-only: Run static shadow-transaction & cross-domain coupling linter, explanation-cost gate, silent 200-OK detector, and shared-core promotion check.',
    inputSchema: {
      type: 'object',
      properties: {
        scenario: {
          type: 'string',
          enum: [
            'baseline',
            'uk_payment_narrowing',
            'uk_bnpl_rollout',
            'silent_200',
            'shadow_tx',
            'cross_domain',
            'double_bleed',
            'payout_before_settlement',
            'clawback_unprotected',
          ],
          default: 'baseline',
        },
      },
    },
  },
  {
    name: 'dce_blast_radius_diff',
    description:
      'Read-only: Compute multi-dimensional Blast-Radius Matrix Diff comparing a scenario against the governed baseline.',
    inputSchema: {
      type: 'object',
      properties: {
        scenario: {
          type: 'string',
          enum: [
            'uk_payment_narrowing',
            'silent_200',
            'shadow_tx',
            'cross_domain',
            'double_bleed',
            'payout_before_settlement',
            'clawback_unprotected',
          ],
        },
      },
      required: ['scenario'],
    },
  },
  {
    name: 'dce_ofrep_export',
    description:
      'Read-only: Export OpenFeature/OFREP v1 bulk evaluation bundle for a RuntimeContext without raw node IDs.',
    inputSchema: {
      type: 'object',
      properties: {
        country: { type: 'string', enum: ['US', 'UK', 'JP', 'ID', 'SG'] },
        channel: { type: 'string', enum: ['app', 'web'] },
      },
      required: ['country', 'channel'],
    },
  },
  {
    name: 'dce_propose_draft',
    description:
      'Proposal-only: Submit a Draft change proposal with lint & blast-radius preview. Strictly stops at Draft/PendingReview; human owners must approve Scheduled/Active releases.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        agent_id: { type: 'string', default: 'coding-agent' },
        scenario: {
          type: 'string',
          enum: [
            'baseline',
            'uk_payment_narrowing',
            'silent_200',
            'shadow_tx',
            'cross_domain',
            'double_bleed',
            'payout_before_settlement',
            'clawback_unprotected',
          ],
          default: 'baseline',
        },
        rules: { type: 'array', description: 'Optional custom ConfigRule[] array' },
      },
      required: ['title'],
    },
  },
];

export function handleMcpRequest(req: JsonRpcRequest): Record<string, unknown> | null {
  const id = req.id ?? null;

  if (req.method === 'notifications/initialized') {
    return null;
  }

  if (req.method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: {
          name: 'domain-config-engine',
          version: '2.0.0',
        },
      },
    };
  }

  if (req.method === 'tools/list') {
    return {
      jsonrpc: '2.0',
      id,
      result: { tools: MCP_TOOLS },
    };
  }

  if (req.method === 'tools/call') {
    const params = req.params ?? {};
    const toolName = String(params.name ?? '');
    const args = (params.arguments ?? {}) as Record<string, unknown>;
    const registry = createDemoRegistry();
    const baseline = getDemoScenario('baseline');

    try {
      let payload: unknown;

      switch (toolName) {
        case 'dce_resolve_context': {
          const scenarioId = (args.scenario as DemoScenarioId) ?? 'baseline';
          const scenario = getDemoScenario(scenarioId);
          payload = resolveAllForContext(registry, scenario.rules, {
            country: (args.country as Exclude<CountryCode, 'GLOBAL'>) ?? 'US',
            channel: (args.channel as ChannelCode) ?? 'web',
            industry: (args.industry as IndustryCode) ?? 'retail',
            user_state: (args.user_state as UserStateCode) ?? 'anonymous',
          });
          break;
        }
        case 'dce_lint_rules': {
          const scenarioId = (args.scenario as DemoScenarioId) ?? 'baseline';
          const scenario = getDemoScenario(scenarioId);
          payload = lintConfiguration(registry, scenario.rules);
          break;
        }
        case 'dce_blast_radius_diff': {
          const scenarioId = (args.scenario as DemoScenarioId) ?? 'uk_payment_narrowing';
          const scenario = getDemoScenario(scenarioId);
          payload = computeBlastRadiusDiff(registry, baseline.rules, scenario.rules);
          break;
        }
        case 'dce_ofrep_export': {
          payload = evaluateOfrepBulk(registry, baseline.rules, {
            country: (args.country as Exclude<CountryCode, 'GLOBAL'>) ?? 'UK',
            channel: (args.channel as ChannelCode) ?? 'web',
          });
          break;
        }
        case 'dce_propose_draft': {
          const gov = new ReleaseGovernanceEngine(registry, {
            title: baseline.title,
            rules: baseline.rules,
          });
          const customRules = Array.isArray(args.rules)
            ? (args.rules as ConfigRule[])
            : getDemoScenario((args.scenario as DemoScenarioId) ?? 'baseline').rules;
          const draft = gov.createDraft(
            String(args.title ?? 'Agent Config Proposal'),
            customRules,
            {
              id: String(args.agent_id ?? 'coding-agent'),
              type: 'agent',
              role: 'agent',
            },
          );
          payload = {
            governance_boundary: 'DRAFT_ONLY_HUMAN_APPROVAL_REQUIRED',
            release_id: draft.release_id,
            state: draft.state,
            risk_tier: draft.risk_tier,
            requires_two_person_approval: draft.requires_two_person_approval,
            snapshot_hash: draft.snapshot_hash,
            blast_radius_summary: {
              changed_cells: draft.blast_radius?.changed_cells ?? 0,
              critical_cells_touched: draft.blast_radius?.critical_cells_touched ?? 0,
              silent_200_count: draft.blast_radius?.silent_200_count ?? 0,
            },
          };
          break;
        }
        default:
          return {
            jsonrpc: '2.0',
            id,
            error: {
              code: -32601,
              message: `Unknown MCP tool: "${toolName}"`,
            },
          };
      }

      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
        },
      };
    } catch (err) {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: true,
          content: [
            {
              type: 'text',
              text: err instanceof Error ? err.message : String(err),
            },
          ],
        },
      };
    }
  }

  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not supported: ${req.method}` },
  };
}

export function startMcpStdioServer(): void {
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on('line', (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const req = JSON.parse(trimmed) as JsonRpcRequest;
      const resp = handleMcpRequest(req);
      if (resp) {
        process.stdout.write(`${JSON.stringify(resp)}\n`);
      }
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({
          jsonrpc: '2.0',
          id: null,
          error: {
            code: -32700,
            message: err instanceof Error ? err.message : 'Parse error',
          },
        })}\n`,
      );
    }
  });
}
