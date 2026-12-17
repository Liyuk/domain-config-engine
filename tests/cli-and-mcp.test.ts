import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { handleMcpRequest } from '../src/cli/mcp.ts';

import { DCE_GITHUB_ACTION_YAML } from '../web/src/pr-gate.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const BIN = path.join(ROOT, 'bin', 'dce.mjs');

describe('CLI Subcommands, MCP Read/Proposal Boundary & Demo Bundle', () => {
  it('runs resolve, lint, diff, promote, release, and ofrep-export via bin/dce.mjs', () => {
    const resolveOut = execFileSync(
      process.execPath,
      [BIN, 'resolve', '--country', 'UK', '--channel', 'web', '--contract', 'commerce'],
      { encoding: 'utf8' },
    );
    const dto = JSON.parse(resolveOut);
    assert.equal(dto.domain, 'commerce');
    assert.equal(dto.values['commerce.checkout.currency'], 'GBP');

    const diffOut = execFileSync(
      process.execPath,
      [BIN, 'diff', '--scenario', 'silent_200', '--json'],
      { encoding: 'utf8' },
    );
    const diff = JSON.parse(diffOut);
    assert.equal(diff.silent_200_count, 15);

    const promoteOut = execFileSync(
      process.execPath,
      [BIN, 'promote', '--json'],
      { encoding: 'utf8' },
    );
    const candidates = JSON.parse(promoteOut);
    assert.ok(Array.isArray(candidates) && candidates.length >= 2);

    const releaseOut = execFileSync(
      process.execPath,
      [BIN, 'release', '--json'],
      { encoding: 'utf8' },
    );
    const release = JSON.parse(releaseOut);
    assert.equal(release.state, 'Active');

    const ofrepOut = execFileSync(
      process.execPath,
      [BIN, 'ofrep-export', '--country', 'JP', '--channel', 'app'],
      { encoding: 'utf8' },
    );
    const ofrep = JSON.parse(ofrepOut);
    assert.equal(ofrep.spec, 'ofrep-v1');
  });

  it('validates examples/github-action/sample-rules.json strictly and keeps workflow snippet in sync', () => {
    const workflowPath = path.join(ROOT, 'examples', 'github-action', 'dce-lint.yml');
    const sampleRulesPath = path.join(ROOT, 'examples', 'github-action', 'sample-rules.json');
    assert.equal(existsSync(workflowPath), true);
    assert.equal(existsSync(sampleRulesPath), true);

    const workflowYaml = readFileSync(workflowPath, 'utf8').trim();
    assert.equal(workflowYaml, DCE_GITHUB_ACTION_YAML.trim());

    const lintOut = execFileSync(
      process.execPath,
      [BIN, 'lint', '--file', sampleRulesPath, '--strict', '--json'],
      { encoding: 'utf8' },
    );
    const lint = JSON.parse(lintOut);
    assert.equal(lint.passed, true);
    assert.equal(lint.error_count, 0);
    assert.equal(lint.warning_count, 0);
  });

  it('supports read-only & Draft-only MCP JSON-RPC requests', () => {
    const initResp = handleMcpRequest({ jsonrpc: '2.0', id: 1, method: 'initialize' })!;
    assert.equal((initResp.result as { serverInfo: { name: string } }).serverInfo.name, 'domain-config-engine');

    const listResp = handleMcpRequest({ jsonrpc: '2.0', id: 2, method: 'tools/list' })!;
    const tools = (listResp.result as { tools: { name: string }[] }).tools;
    assert.equal(tools.length, 5);

    const proposeResp = handleMcpRequest({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: {
        name: 'dce_propose_draft',
        arguments: { title: 'Agent Suggested Change', scenario: 'uk_bnpl_rollout' },
      },
    })!;
    const text = (proposeResp.result as { content: { text: string }[] }).content[0]!.text;
    const parsed = JSON.parse(text);
    assert.equal(parsed.state, 'Draft');
    assert.equal(parsed.governance_boundary, 'DRAFT_ONLY_HUMAN_APPROVAL_REQUIRED');
  });

  it('verifies clean dist/ without tests and standalone docs/index.html has zero CDN links or seed clutter', () => {
    assert.equal(existsSync(path.join(ROOT, 'dist', 'tests')), false);
    assert.equal(existsSync(path.join(ROOT, 'dist', 'src', 'index.js')), true);

    const htmlPath = path.join(ROOT, 'docs', 'index.html');
    const nojekyllPath = path.join(ROOT, 'docs', '.nojekyll');
    assert.equal(existsSync(htmlPath), true);
    assert.equal(existsSync(nojekyllPath), true);

    const html = readFileSync(htmlPath, 'utf8');
    assert.ok(html.includes('domain-config-engine'));
    assert.ok(html.includes('v1.2.0'));
    assert.equal(html.includes('Seed = 20261214'), false);
    assert.equal(html.includes('种子 = 20261214'), false);
    assert.equal(/https?:\/\/(cdn\.|unpkg\.|fonts\.googleapis)/i.test(html), false);
  });
});
