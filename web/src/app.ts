import {
  ALL_CHANNELS,
  ALL_COUNTRIES,
  ALL_INDUSTRIES,
  ALL_USER_STATES,
  ALLOWED_TRANSITIONS,
  CONFIG_LAYERS,
  DEMO_SEED,
  RELEASE_STATES,
  computeBlastRadiusDiff,
  createDemoRegistry,
  evaluateOfrepBulk,
  evaluateOfrepKey,
  getDemoScenario,
  lintConfiguration,
  projectToDomainConsumer,
  promoteSharedCore,
  ReleaseGovernanceEngine,
  resolveAllForContext,
  type ChannelCode,
  type ConfigLayer,
  type ConfigRule,
  type ConfigValue,
  type CountryCode,
  type DemoScenarioId,
  type DomainName,
  type IndustryCode,
  type MatrixCellDiff,
  type ReleaseRecord,
  type ResolvedConfigCell,
  type UserStateCode,
} from '../../src/index.ts';

type TabId = 'explorer' | 'diff' | 'linter' | 'release';

interface AppState {
  tab: TabId;
  theme: 'light' | 'dark';
  // Tab 1: Explorer
  scenario: DemoScenarioId;
  country: Exclude<CountryCode, 'GLOBAL'>;
  channel: ChannelCode;
  industry: IndustryCode;
  user_state: UserStateCode;
  domainFilter: 'all' | DomainName;
  selectedKey: string;
  contractTab: 'provenance' | 'contract' | 'ofrep';
  // Tab 2: Diff
  diffPreset: DemoScenarioId | 'promoted' | 'custom';
  customDiffRules: ConfigRule[];
  selectedMatrixCellIdx: number | null;
  editorKey: string;
  editorDomain: DomainName;
  editorScopeLevel: 'global' | 'region' | 'country' | 'channel';
  editorScopeValue: string;
  editorValueText: string;
  editorError: string | null;
  // Tab 3: Linter
  linterScenario: DemoScenarioId;
  linterRules: ConfigRule[];
  customLinterNotice: string | null;
  // Tab 4: Release
  releasePreset: 'uk_bnpl_rollout' | 'jp_date_low' | 'silent_200';
  govEngine: ReleaseGovernanceEngine;
  activeReleaseId: string;
  governanceNotice: { kind: 'info' | 'error' | 'pass'; text: string } | null;
  ofrepViewCountry: Exclude<CountryCode, 'GLOBAL'>;
}

const registry = createDemoRegistry();
const baseline = getDemoScenario('baseline');

function createInitialGovernanceEngine(
  preset: AppState['releasePreset'],
): { govEngine: ReleaseGovernanceEngine; activeReleaseId: string } {
  const govEngine = new ReleaseGovernanceEngine(registry, {
    release_id: 'REL-0000',
    title: baseline.title,
    rules: baseline.rules,
  });

  let rules: ConfigRule[];
  let title: string;
  if (preset === 'uk_bnpl_rollout') {
    const s = getDemoScenario('uk_bnpl_rollout');
    rules = s.rules;
    title = s.title;
  } else if (preset === 'silent_200') {
    const s = getDemoScenario('silent_200');
    rules = s.rules;
    title = s.title;
  } else {
    title = 'JP Product Card Date Format Copy Tweak (Low Risk)';
    rules = [
      ...baseline.rules.filter((r) => r.id !== 'rule-jp-date-format'),
      {
        id: 'rule-jp-date-format-v2',
        key: 'presentation.locale.date_format',
        author_domain: 'content',
        scope: { level: 'country', value: 'JP' },
        value: 'YYYY/MM/DD',
        owner: 'jp-l10n-lead',
        ttl_or_review_date: '2027-12-31',
        rationale: 'Compact slash date format on JP storefront.',
        hits_30d: 1400,
      },
    ];
  }

  const draft = govEngine.createDraft(title, rules, {
    id: 'engineer.li',
    type: 'human',
    role: 'domain_owner',
    domain: 'commerce',
  });
  return { govEngine, activeReleaseId: draft.release_id };
}

function getTabFromUrl(): TabId {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('tab');
  if (raw === 'explorer' || raw === 'diff' || raw === 'linter' || raw === 'release') {
    return raw;
  }
  return 'explorer';
}

const initialGov = createInitialGovernanceEngine('uk_bnpl_rollout');
const initialDiffScenario = getDemoScenario('uk_payment_narrowing');
const initialLinterScenario = getDemoScenario('shadow_tx');

const state: AppState = {
  tab: getTabFromUrl(),
  theme: 'light',
  scenario: 'baseline',
  country: 'UK',
  channel: 'web',
  industry: 'retail',
  user_state: 'anonymous',
  domainFilter: 'all',
  selectedKey: 'commerce.payment.allowed_methods',
  contractTab: 'provenance',
  diffPreset: 'uk_payment_narrowing',
  customDiffRules: initialDiffScenario.rules,
  selectedMatrixCellIdx: null,
  editorKey: 'presentation.product_card.fields',
  editorDomain: 'commerce',
  editorScopeLevel: 'channel',
  editorScopeValue: 'web',
  editorValueText: '["title", "rating", "seller_badge"]',
  editorError: null,
  linterScenario: 'shadow_tx',
  linterRules: initialLinterScenario.rules,
  customLinterNotice: null,
  releasePreset: 'uk_bnpl_rollout',
  govEngine: initialGov.govEngine,
  activeReleaseId: initialGov.activeReleaseId,
  governanceNotice: null,
  ofrepViewCountry: 'UK',
};

function esc(value: unknown): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatVal(val: ConfigValue): string {
  if (Array.isArray(val)) {
    return `[${val.join(', ')}]`;
  }
  return typeof val === 'string' ? `"${val}"` : String(val);
}

function setTab(tab: TabId): void {
  state.tab = tab;
  const url = new URL(window.location.href);
  url.searchParams.set('tab', tab);
  window.history.replaceState({}, '', url.toString());
  render();
}

function layerLabel(layer: ConfigLayer): string {
  switch (layer) {
    case 'capability':
      return '1. Capability';
    case 'business_policy':
      return '2. Business Policy';
    case 'presentation':
      return '3. Presentation';
    case 'orchestration':
      return '4. Orchestration';
  }
}

function renderTopbar(): string {
  return `
  <header class="topbar">
    <div class="brand">
      <div class="brand-title-row">
        <span class="brand-logo">DCE</span>
        <div>
          <h1>domain-config-engine</h1>
          <p class="subtitle">4-Layer Business-Domain Config · Inheritance Provenance · Shadow-Tx Linter · 10-State Governance (Seed = ${DEMO_SEED})</p>
        </div>
      </div>
    </div>
    <div class="top-actions">
      <a class="btn btn-ghost" href="https://github.com/Liyuk/domain-config-engine" target="_blank" rel="noopener">GitHub Repo</a>
      <button class="btn btn-ghost" data-action="toggle-theme">${state.theme === 'light' ? 'Dark Mode' : 'Light Mode'}</button>
      <button class="btn btn-ghost" data-action="reset-all">Reset Demo</button>
    </div>
  </header>
  <nav class="tabs" role="tablist" aria-label="Explorer sections">
    <button class="tab-btn ${state.tab === 'explorer' ? 'active' : ''}" data-tab="explorer" role="tab" aria-selected="${state.tab === 'explorer'}">1. 4-Layer Provenance Explorer</button>
    <button class="tab-btn ${state.tab === 'diff' ? 'active' : ''}" data-tab="diff" role="tab" aria-selected="${state.tab === 'diff'}">2. Blast-Radius Matrix Diff</button>
    <button class="tab-btn ${state.tab === 'linter' ? 'active' : ''}" data-tab="linter" role="tab" aria-selected="${state.tab === 'linter'}">3. Shadow-Tx Boundary Linter</button>
    <button class="tab-btn ${state.tab === 'release' ? 'active' : ''}" data-tab="release" role="tab" aria-selected="${state.tab === 'release'}">4. 10-State Release &amp; OFREP</button>
  </nav>`;
}

function renderExplorerTab(): string {
  const scenarioObj = getDemoScenario(state.scenario);
  const snapshot = resolveAllForContext(registry, scenarioObj.rules, {
    country: state.country,
    channel: state.channel,
    industry: state.industry,
    user_state: state.user_state,
    campaign_stage: state.scenario === 'uk_payment_narrowing' ? 'flash_sale' : 'baseline',
  });
  const lint = lintConfiguration(registry, scenarioObj.rules);

  const visibleCells = snapshot.cells.filter(
    (c) => state.domainFilter === 'all' || c.owning_domain === state.domainFilter,
  );
  const selectedCell: ResolvedConfigCell =
    snapshot.by_key[state.selectedKey] ??
    visibleCells[0] ??
    snapshot.cells[0]!;

  const contractDto = projectToDomainConsumer(snapshot, selectedCell.owning_domain);
  const ofrepFlag = evaluateOfrepKey(
    registry,
    scenarioObj.rules,
    selectedCell.key,
    snapshot.runtime_context,
  );

  const groupedHtml = CONFIG_LAYERS.map((layer) => {
    const items = visibleCells.filter((c) => c.layer === layer);
    if (items.length === 0) return '';
    return `
      <div class="layer-group">
        <div class="layer-group-header">
          <span class="layer-pill layer-${layer}">${esc(layerLabel(layer))}</span>
          <span class="muted">${items.length} key(s)</span>
        </div>
        <div class="table-wrap">
          <table class="config-table">
            <thead>
              <tr>
                <th>Schema Key</th>
                <th>Domain</th>
                <th>Strategy</th>
                <th>Blast</th>
                <th>Resolved Value</th>
                <th>Winning Scope</th>
              </tr>
            </thead>
            <tbody>
              ${items
                .map((cell) => {
                  const isSel = cell.key === selectedCell.key;
                  const hasWarning =
                    cell.sourceProvenance.blocked_additions.length > 0 ||
                    Boolean(cell.sourceProvenance.lock_reason);
                  return `
                    <tr class="clickable-row ${isSel ? 'selected' : ''}" data-select-key="${esc(cell.key)}">
                      <td class="mono key-cell">
                        <div>${esc(cell.key)}</div>
                        ${hasWarning ? `<span class="mini-flag">Guardrail Triggered</span>` : ''}
                      </td>
                      <td><span class="badge domain-${cell.owning_domain}">${esc(cell.owning_domain)}</span></td>
                      <td><span class="badge strategy-${cell.merge_strategy}">${esc(cell.merge_strategy)}</span></td>
                      <td><span class="badge risk-${cell.risk_tier}">${esc(cell.blast_radius)}</span></td>
                      <td class="mono val-cell">${esc(formatVal(cell.value))}</td>
                      <td class="mono scope-cell">${esc(cell.sourceProvenance.winning_scope_label)}</td>
                    </tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }).join('');

  return `
  <section class="panel controls-panel">
    <div class="control-row">
      <div class="control-group">
        <label>Market</label>
        <div class="pill-group">
          ${ALL_COUNTRIES.map(
            (c) => `<button class="pill-btn ${state.country === c ? 'active' : ''}" data-country="${c}">${c}</button>`,
          ).join('')}
        </div>
      </div>
      <div class="control-group">
        <label>Channel</label>
        <div class="pill-group">
          ${ALL_CHANNELS.map(
            (ch) => `<button class="pill-btn ${state.channel === ch ? 'active' : ''}" data-channel="${ch}">${ch.toUpperCase()}</button>`,
          ).join('')}
        </div>
      </div>
      <div class="control-group">
        <label>Industry</label>
        <select data-select="industry">
          ${ALL_INDUSTRIES.map((i) => `<option value="${i}" ${state.industry === i ? 'selected' : ''}>${i}</option>`).join('')}
        </select>
      </div>
      <div class="control-group">
        <label>User State</label>
        <select data-select="user_state">
          ${ALL_USER_STATES.map((u) => `<option value="${u}" ${state.user_state === u ? 'selected' : ''}>${u}</option>`).join('')}
        </select>
      </div>
      <div class="control-group">
        <label>Domain</label>
        <select data-select="domainFilter">
          <option value="all" ${state.domainFilter === 'all' ? 'selected' : ''}>All 5 Domains</option>
          <option value="commerce" ${state.domainFilter === 'commerce' ? 'selected' : ''}>Commerce</option>
          <option value="search" ${state.domainFilter === 'search' ? 'selected' : ''}>Search</option>
          <option value="growth" ${state.domainFilter === 'growth' ? 'selected' : ''}>Growth</option>
          <option value="operations" ${state.domainFilter === 'operations' ? 'selected' : ''}>Operations</option>
          <option value="content" ${state.domainFilter === 'content' ? 'selected' : ''}>Content</option>
        </select>
      </div>
      <div class="control-group grow">
        <label>Scenario</label>
        <select data-select="scenario">
          <option value="baseline" ${state.scenario === 'baseline' ? 'selected' : ''}>Governed Baseline (Clean)</option>
          <option value="uk_payment_narrowing" ${state.scenario === 'uk_payment_narrowing' ? 'selected' : ''}>Merge Guardrails: Intersect + Floor Clamp</option>
          <option value="uk_bnpl_rollout" ${state.scenario === 'uk_bnpl_rollout' ? 'selected' : ''}>UK BNPL Rollout + Core Promotion</option>
          <option value="silent_200" ${state.scenario === 'silent_200' ? 'selected' : ''}>Fault: Silent 200-OK Price Drop</option>
          <option value="shadow_tx" ${state.scenario === 'shadow_tx' ? 'selected' : ''}>Fault: Shadow-Transaction Formula</option>
          <option value="cross_domain" ${state.scenario === 'cross_domain' ? 'selected' : ''}>Fault: Cross-Domain Growth Override</option>
        </select>
      </div>
    </div>
  </section>

  <section class="kpi-grid">
    <div class="kpi-card">
      <div class="kpi-label">RuntimeContext (Single-Pass)</div>
      <div class="kpi-value mono">${esc(snapshot.runtime_context.region.toUpperCase())}/${esc(snapshot.runtime_context.country)} · ${esc(snapshot.runtime_context.channel)}</div>
      <div class="kpi-sub mono">sha256: ${esc(snapshot.runtime_context.context_hash.slice(0, 16))}</div>
    </div>
    <div class="kpi-card ${lint.passed ? 'kpi-pass' : 'kpi-fail'}">
      <div class="kpi-label">Static Boundary Linter</div>
      <div class="kpi-value">${lint.passed ? 'PASS' : 'FAIL'} (${lint.error_count} err / ${lint.warning_count} warn)</div>
      <div class="kpi-sub">4-layer isolation &amp; ACL check</div>
    </div>
    <div class="kpi-card ${lint.scorecard.max_explanation_cost > 20 ? 'kpi-fail' : 'kpi-pass'}">
      <div class="kpi-label">Max Explanation Cost</div>
      <div class="kpi-value">${lint.scorecard.max_explanation_cost} / 20</div>
      <div class="kpi-sub">${lint.scorecard.max_explanation_cost > 20 ? 'Shadow logic rejected' : 'Declarative config budget ok'}</div>
    </div>
    <div class="kpi-card ${lint.scorecard.silent_200_risks > 0 ? 'kpi-fail' : 'kpi-pass'}">
      <div class="kpi-label">Silent 200-OK Risks</div>
      <div class="kpi-value">${lint.scorecard.silent_200_risks} cell(s)</div>
      <div class="kpi-sub">${lint.scorecard.silent_200_risks > 0 ? 'Missing price/contract fallback' : 'All protocol contracts intact'}</div>
    </div>
    <div class="kpi-card kpi-info">
      <div class="kpi-label">Shared-Core Ready (&ge;3 Markets)</div>
      <div class="kpi-value">${lint.scorecard.shared_core_promotion_ready} key(s)</div>
      <div class="kpi-sub">${lint.scorecard.regional_override_count} active regional overrides</div>
    </div>
  </section>

  <div class="split-layout">
    <div class="panel">
      <div class="panel-header">
        <div>
          <h2>4-Layer Isolated Configuration Snapshot</h2>
          <p class="muted">Click any schema key to inspect its single-pass inheritance waterfall and provenance without brittle node IDs.</p>
        </div>
      </div>
      ${groupedHtml}
    </div>

    <aside class="panel inspector-panel">
      <div class="panel-header">
        <div>
          <span class="badge layer-${selectedCell.layer}">${esc(selectedCell.layer)}</span>
          <h2 class="mono inspector-title">${esc(selectedCell.key)}</h2>
          <p class="muted">Owner: <strong>${esc(selectedCell.effective_owner)}</strong> · Domain: <strong>${esc(selectedCell.owning_domain)}</strong> · TTL: <span class="mono">${esc(selectedCell.ttl_or_review_date)}</span></p>
        </div>
      </div>

      <div class="resolved-hero">
        <div class="resolved-label">Effective Resolved Value (${esc(selectedCell.merge_strategy)})</div>
        <div class="resolved-value mono">${esc(formatVal(selectedCell.value))}</div>
        <div class="resolved-meta">
          <span>Winning Scope: <strong class="mono">${esc(selectedCell.sourceProvenance.winning_scope_label)}</strong></span>
          <span>Blast Radius: <strong class="badge risk-${selectedCell.risk_tier}">${esc(selectedCell.blast_radius)} (${esc(selectedCell.risk_tier)})</strong></span>
        </div>
      </div>

      ${
        selectedCell.sourceProvenance.blocked_additions.length > 0
          ? `<div class="alert alert-warn">
              <strong>restricted_intersect Blocked Expansion:</strong> Child market attempted to introduce [${esc(selectedCell.sourceProvenance.blocked_additions.join(', '))}] missing from parent allowlist.
            </div>`
          : ''
      }
      ${
        selectedCell.sourceProvenance.lock_reason
          ? `<div class="alert alert-info">
              <strong>locked_floor Enforcement:</strong> ${esc(selectedCell.sourceProvenance.lock_reason)}
            </div>`
          : ''
      }

      <div class="subtabs">
        <button class="subtab-btn ${state.contractTab === 'provenance' ? 'active' : ''}" data-contract-tab="provenance">Provenance Waterfall</button>
        <button class="subtab-btn ${state.contractTab === 'contract' ? 'active' : ''}" data-contract-tab="contract">Product Contract DTO</button>
        <button class="subtab-btn ${state.contractTab === 'ofrep' ? 'active' : ''}" data-contract-tab="ofrep">OFREP v1 Flag</button>
      </div>

      ${
        state.contractTab === 'provenance'
          ? `
            <div class="waterfall">
              ${selectedCell.sourceProvenance.merge_trace
                .map(
                  (step, idx) => `
                  <div class="waterfall-step action-${step.action}">
                    <div class="step-head">
                      <span class="step-num">${idx + 1}</span>
                      <span class="mono step-scope">${esc(step.scope_label)}</span>
                      <span class="badge action-badge-${step.action}">${esc(step.action)}</span>
                    </div>
                    <div class="step-body">
                      <div class="step-io"><span class="muted">Input:</span> <code>${esc(formatVal(step.input_value))}</code></div>
                      <div class="step-io"><span class="muted">Result:</span> <code>${esc(formatVal(step.resulting_value))}</code></div>
                      <div class="step-note">${esc(step.note)}</div>
                    </div>
                  </div>`,
                )
                .join('')}
            </div>
            ${
              selectedCell.sourceProvenance.shadowed_values.length > 0
                ? `<div class="shadowed-box">
                    <h4>Shadowed / Narrowed Ancestor Values</h4>
                    <ul>
                      ${selectedCell.sourceProvenance.shadowed_values
                        .map(
                          (sv) =>
                            `<li><span class="mono">${esc(sv.scope_label)}</span> = <code>${esc(formatVal(sv.value))}</code> — ${esc(sv.reason)}</li>`,
                        )
                        .join('')}
                    </ul>
                  </div>`
                : ''
            }`
          : state.contractTab === 'contract'
            ? `<div class="code-box">
                <p class="muted">Read-only domain consumer contract (internal rule IDs stripped; product code depends only on typed values + <code>context_hash</code>):</p>
                <pre>${esc(JSON.stringify(contractDto, null, 2))}</pre>
              </div>`
            : `<div class="code-box">
                <p class="muted">OpenFeature Remote Evaluation Protocol (OFREP v1) output for this cell:</p>
                <pre>${esc(JSON.stringify(ofrepFlag, null, 2))}</pre>
              </div>`
      }
    </aside>
  </div>`;
}

function renderDiffTab(): string {
  const diff = computeBlastRadiusDiff(registry, baseline.rules, state.customDiffRules);
  const lint = lintConfiguration(registry, state.customDiffRules);

  const countries = ALL_COUNTRIES;
  const columns: { industry: IndustryCode; channel: ChannelCode; label: string }[] = [
    { industry: 'retail', channel: 'app', label: 'Retail · App' },
    { industry: 'retail', channel: 'web', label: 'Retail · Web' },
    { industry: 'digital_goods', channel: 'app', label: 'Digital · App' },
    { industry: 'digital_goods', channel: 'web', label: 'Digital · Web' },
    { industry: 'b2b', channel: 'app', label: 'B2B · App' },
    { industry: 'b2b', channel: 'web', label: 'B2B · Web' },
  ];

  const selectedCellDiff: MatrixCellDiff | null =
    state.selectedMatrixCellIdx !== null
      ? (diff.cells[state.selectedMatrixCellIdx] ?? null)
      : diff.cells.find((c) => c.changed) ?? null;

  return `
  <section class="panel controls-panel">
    <div class="preset-bar">
      <span class="preset-label">Presets:</span>
      <button class="pill-btn ${state.diffPreset === 'uk_payment_narrowing' ? 'active' : ''}" data-diff-preset="uk_payment_narrowing">UK Narrowing + Floor Clamp</button>
      <button class="pill-btn ${state.diffPreset === 'silent_200' ? 'active' : ''}" data-diff-preset="silent_200">Silent 200-OK Price Drop</button>
      <button class="pill-btn ${state.diffPreset === 'uk_bnpl_rollout' ? 'active' : ''}" data-diff-preset="uk_bnpl_rollout">UK BNPL + Core Promotion</button>
      <button class="pill-btn ${state.diffPreset === 'cross_domain' ? 'active' : ''}" data-diff-preset="cross_domain">Cross-Domain Growth Write</button>
      <button class="pill-btn ${state.diffPreset === 'promoted' ? 'active' : ''}" data-diff-preset="promoted">Apply 3-Market Shared-Core Promotion</button>
    </div>

    <div class="editor-grid">
      <div class="control-group">
        <label>Target Key</label>
        <select data-editor="editorKey">
          ${registry
            .all()
            .map(
              (s) =>
                `<option value="${esc(s.key)}" ${state.editorKey === s.key ? 'selected' : ''}>${esc(s.key)} (${s.merge_strategy})</option>`,
            )
            .join('')}
        </select>
      </div>
      <div class="control-group">
        <label>Author Domain (ACL)</label>
        <select data-editor="editorDomain">
          <option value="commerce" ${state.editorDomain === 'commerce' ? 'selected' : ''}>commerce</option>
          <option value="search" ${state.editorDomain === 'search' ? 'selected' : ''}>search</option>
          <option value="growth" ${state.editorDomain === 'growth' ? 'selected' : ''}>growth</option>
          <option value="operations" ${state.editorDomain === 'operations' ? 'selected' : ''}>operations</option>
          <option value="content" ${state.editorDomain === 'content' ? 'selected' : ''}>content</option>
        </select>
      </div>
      <div class="control-group">
        <label>Scope</label>
        <div class="inline-pair">
          <select data-editor="editorScopeLevel">
            <option value="global" ${state.editorScopeLevel === 'global' ? 'selected' : ''}>global</option>
            <option value="region" ${state.editorScopeLevel === 'region' ? 'selected' : ''}>region</option>
            <option value="country" ${state.editorScopeLevel === 'country' ? 'selected' : ''}>country</option>
            <option value="channel" ${state.editorScopeLevel === 'channel' ? 'selected' : ''}>channel</option>
          </select>
          <input type="text" data-editor-input="editorScopeValue" value="${esc(state.editorScopeValue)}" placeholder="US / eu / web">
        </div>
      </div>
      <div class="control-group grow">
        <label>Proposed JSON Value</label>
        <input type="text" class="mono" data-editor-input="editorValueText" value="${esc(state.editorValueText)}">
      </div>
      <div class="control-group align-end">
        <button class="btn btn-primary" data-action="apply-live-edit">Simulate Blast Radius</button>
      </div>
    </div>
    ${state.editorError ? `<div class="alert alert-fail">${esc(state.editorError)}</div>` : ''}
  </section>

  <section class="kpi-grid">
    <div class="kpi-card ${diff.changed_cells > 0 ? 'kpi-info' : ''}">
      <div class="kpi-label">Matrix Cells Impacted</div>
      <div class="kpi-value">${diff.changed_cells} / ${diff.total_cells}</div>
      <div class="kpi-sub">5 Markets × 3 Industries × 2 Channels</div>
    </div>
    <div class="kpi-card ${diff.critical_cells_touched > 0 ? 'kpi-warn' : 'kpi-pass'}">
      <div class="kpi-label">Critical (Money/Safety/Privacy)</div>
      <div class="kpi-value">${diff.critical_cells_touched} cells</div>
      <div class="kpi-sub">High-tier cells: ${diff.high_cells_touched}</div>
    </div>
    <div class="kpi-card ${diff.silent_200_count > 0 ? 'kpi-fail' : 'kpi-pass'}">
      <div class="kpi-label">Silent 200-OK Breaks</div>
      <div class="kpi-value">${diff.silent_200_count} cells</div>
      <div class="kpi-sub">${diff.silent_200_count > 0 ? 'Blocked before Canary' : 'Zero protocol breaks'}</div>
    </div>
    <div class="kpi-card ${lint.passed ? 'kpi-pass' : 'kpi-fail'}">
      <div class="kpi-label">Linter &amp; ACL Gate</div>
      <div class="kpi-value">${lint.passed ? 'APPROVED FOR REVIEW' : `BLOCKED (${lint.error_count} err)`}</div>
      <div class="kpi-sub">Affected markets: ${esc(diff.affected_markets.join(', ') || 'none')}</div>
    </div>
  </section>

  <section class="panel">
    <div class="panel-header">
      <div>
        <h2>Blast-Radius Matrix (Market × Industry × Channel)</h2>
        <p class="muted">Click any cell to inspect exact Before vs. After config values, blocked expansions, and Silent 200-OK contract diagnostics.</p>
      </div>
    </div>
    <div class="table-wrap">
      <table class="matrix-table">
        <thead>
          <tr>
            <th>Market</th>
            ${columns.map((col) => `<th>${esc(col.label)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${countries
            .map(
              (country) => `
              <tr>
                <td class="mono country-col">${country}</td>
                ${columns
                  .map((col) => {
                    const idx = diff.cells.findIndex(
                      (c) =>
                        c.context.country === country &&
                        c.context.industry === col.industry &&
                        c.context.channel === col.channel,
                    );
                    const cell = diff.cells[idx]!;
                    const isSelected = selectedCellDiff?.context.context_hash === cell.context.context_hash;
                    const cls =
                      cell.silent_200_errors.length > 0
                        ? 'cell-broken'
                        : cell.changed
                          ? `cell-changed-${cell.highest_risk_tier}`
                          : 'cell-unchanged';
                    const summary =
                      cell.silent_200_errors.length > 0
                        ? 'SILENT 200-OK'
                        : cell.changed
                          ? `${cell.key_diffs.length} diff (${cell.highest_risk_tier})`
                          : 'Unchanged';
                    const firstBadge =
                      cell.key_diffs[0]?.blocked_additions.length
                        ? 'Blocked Exp'
                        : cell.key_diffs[0]?.lock_reason
                          ? 'Floor Clamped'
                          : '';
                    return `
                      <td>
                        <button class="matrix-cell-btn ${cls} ${isSelected ? 'selected' : ''}" data-matrix-idx="${idx}">
                          <span class="cell-status">${esc(summary)}</span>
                          ${firstBadge ? `<span class="cell-subbadge">${esc(firstBadge)}</span>` : ''}
                          ${cell.key_diffs.length > 0 ? `<span class="cell-key mono">${esc(cell.key_diffs[0]!.key.split('.').slice(-2).join('.'))}</span>` : ''}
                        </button>
                      </td>`;
                  })
                  .join('')}
              </tr>`,
            )
            .join('')}
        </tbody>
      </table>
    </div>
  </section>

  ${
    selectedCellDiff
      ? `<section class="panel">
          <div class="panel-header">
            <h2>Cell Diff Detail: ${esc(selectedCellDiff.context.country)} / ${esc(selectedCellDiff.context.industry)} / ${esc(selectedCellDiff.context.channel)}</h2>
          </div>
          ${
            selectedCellDiff.silent_200_errors.length > 0
              ? `<div class="alert alert-fail">${selectedCellDiff.silent_200_errors.map(esc).join('<br>')}</div>`
              : ''
          }
          ${
            selectedCellDiff.key_diffs.length === 0
              ? '<p class="muted">No key values changed for this context cell.</p>'
              : `<div class="table-wrap"><table class="config-table">
                  <thead>
                    <tr>
                      <th>Key</th>
                      <th>Risk</th>
                      <th>Before (Baseline)</th>
                      <th>After (Proposed)</th>
                      <th>Guardrail Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${selectedCellDiff.key_diffs
                      .map(
                        (kd) => `
                        <tr>
                          <td class="mono">${esc(kd.key)}</td>
                          <td><span class="badge risk-${kd.risk_tier}">${esc(kd.blast_radius)}</span></td>
                          <td class="mono val-before">${esc(formatVal(kd.before))}<br><span class="muted">${esc(kd.winning_scope_before)}</span></td>
                          <td class="mono val-after">${esc(formatVal(kd.after))}<br><span class="muted">${esc(kd.winning_scope_after)}</span></td>
                          <td>
                            ${kd.blocked_additions.length > 0 ? `<div class="badge risk-critical">Blocked expansion: ${esc(kd.blocked_additions.join(', '))}</div>` : ''}
                            ${kd.lock_reason ? `<div class="badge strategy-locked_floor">${esc(kd.lock_reason)}</div>` : ''}
                            ${kd.blocked_additions.length === 0 && !kd.lock_reason ? '<span class="muted">Clean diff</span>' : ''}
                          </td>
                        </tr>`,
                      )
                      .join('')}
                  </tbody>
                </table></div>`
          }
        </section>`
      : ''
  }`;
}

function renderLinterTab(): string {
  const report = lintConfiguration(registry, state.linterRules);
  const topCosts = [...report.explanation_costs]
    .sort((a, b) => b.total_score - a.total_score)
    .slice(0, 8);

  return `
  <section class="panel controls-panel">
    <div class="preset-bar">
      <span class="preset-label">Test Rule Sets:</span>
      <button class="pill-btn ${state.linterScenario === 'shadow_tx' ? 'active' : ''}" data-linter-preset="shadow_tx">Inject Shadow-Transaction (Cost=48)</button>
      <button class="pill-btn ${state.linterScenario === 'silent_200' ? 'active' : ''}" data-linter-preset="silent_200">Inject Silent 200-OK Price Drop</button>
      <button class="pill-btn ${state.linterScenario === 'cross_domain' ? 'active' : ''}" data-linter-preset="cross_domain">Inject Cross-Domain + Floor Attack</button>
      <button class="pill-btn ${state.linterScenario === 'uk_payment_narrowing' ? 'active' : ''}" data-linter-preset="uk_payment_narrowing">Floor Downgrade Attempt</button>
      <button class="pill-btn ${state.linterScenario === 'baseline' ? 'active' : ''}" data-linter-preset="baseline">Restore Healthy Baseline</button>
    </div>
    ${state.customLinterNotice ? `<div class="alert alert-pass">${esc(state.customLinterNotice)}</div>` : ''}
  </section>

  <section class="kpi-grid">
    <div class="kpi-card ${report.passed ? 'kpi-pass' : 'kpi-fail'}">
      <div class="kpi-label">Boundary Gate Status</div>
      <div class="kpi-value">${report.passed ? 'PASSED' : 'REJECTED'}</div>
      <div class="kpi-sub">${report.error_count} error(s), ${report.warning_count} warning(s)</div>
    </div>
    <div class="kpi-card ${report.scorecard.max_explanation_cost > 20 ? 'kpi-fail' : 'kpi-pass'}">
      <div class="kpi-label">Peak Explanation Cost</div>
      <div class="kpi-value">${report.scorecard.max_explanation_cost} / 20</div>
      <div class="kpi-sub">${report.scorecard.max_explanation_cost > 20 ? 'Move to Plugin / Domain Service' : 'Within declarative budget'}</div>
    </div>
    <div class="kpi-card ${report.scorecard.cross_domain_violations > 0 ? 'kpi-fail' : 'kpi-pass'}">
      <div class="kpi-label">Domain ACL Violations</div>
      <div class="kpi-value">${report.scorecard.cross_domain_violations}</div>
      <div class="kpi-sub">Cross-domain direct writes</div>
    </div>
    <div class="kpi-card kpi-info">
      <div class="kpi-label">Shared-Core Promotion Queue</div>
      <div class="kpi-value">${report.promotion_candidates.length} ready</div>
      <div class="kpi-sub">Regional overrides: ${report.scorecard.regional_override_count}</div>
    </div>
  </section>

  <div class="split-layout">
    <section class="panel">
      <div class="panel-header">
        <div>
          <h2>Static Boundary Diagnostics &amp; Triage</h2>
          <p class="muted">Detects shadow transaction math, Silent 200-OK contract drops, cross-domain ACL breaches, missing TTL/owners, and raw attribute leaks.</p>
        </div>
      </div>
      <div class="diag-list">
        ${report.diagnostics
          .map(
            (d) => `
            <div class="diag-card sev-${d.severity}">
              <div class="diag-head">
                <span class="badge sev-badge-${d.severity}">${d.severity.toUpperCase()}</span>
                <strong class="mono">${esc(d.code)}</strong>
                <span class="mono muted">${esc(d.key)}</span>
                ${d.triage_target ? `<span class="badge triage-badge">Triage &rarr; ${esc(d.triage_target)}</span>` : ''}
              </div>
              <p class="diag-msg">${esc(d.message)}</p>
              <p class="diag-fix"><strong>Remediation:</strong> ${esc(d.remediation)}</p>
            </div>`,
          )
          .join('')}
      </div>
    </section>

    <aside class="panel">
      <div class="panel-header">
        <div>
          <h2>Explanation Cost Scorer (Threshold = 20)</h2>
          <p class="muted">Measures condition depth, cross-domain coupling, and expression complexity per rule.</p>
        </div>
      </div>
      <div class="table-wrap">
        <table class="config-table">
          <thead>
            <tr>
              <th>Rule ID</th>
              <th>Depth</th>
              <th>X-Dom</th>
              <th>Expr</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            ${topCosts
              .map(
                (c) => `
                <tr>
                  <td class="mono">${esc(c.rule_id)}</td>
                  <td class="mono">${c.condition_depth_score}</td>
                  <td class="mono">${c.cross_domain_score}</td>
                  <td class="mono">${c.expr_mutation_score}</td>
                  <td><span class="badge cost-${c.status}">${c.total_score} / ${c.threshold}</span></td>
                </tr>`,
              )
              .join('')}
          </tbody>
        </table>
      </div>

      <div class="panel-header spaced-top">
        <div>
          <h3>Shared-Core Promotion Detector (&ge; 3 Markets)</h3>
          <p class="muted">Identical regional overrides stabilized across &ge; 3 markets promote cleanly into global core.</p>
        </div>
      </div>
      ${
        report.promotion_candidates.length === 0
          ? '<p class="muted">All stabilized multi-market rules are already promoted to global core.</p>'
          : report.promotion_candidates
              .map(
                (cand) => `
                <div class="promo-card">
                  <div class="mono"><strong>${esc(cand.key)}</strong> = <code>${esc(formatVal(cand.value))}</code></div>
                  <div class="muted">Markets (${cand.matching_markets.length}): ${esc(cand.matching_markets.join(', '))}</div>
                  <button class="btn btn-primary btn-sm" data-promote-key="${esc(cand.key)}">Promote to Global Core</button>
                </div>`,
              )
              .join('')
      }
    </aside>
  </div>`;
}

function renderReleaseTab(): string {
  const release: ReleaseRecord = state.govEngine.getRelease(state.activeReleaseId);
  const activeSnap = state.govEngine.getActiveSnapshot();
  const ofrepBulk = evaluateOfrepBulk(
    registry,
    activeSnap?.rules ?? baseline.rules,
    { country: state.ofrepViewCountry, channel: 'web', industry: 'retail' },
  );

  const allowed = ALLOWED_TRANSITIONS[release.state];

  return `
  <section class="panel controls-panel">
    <div class="preset-bar">
      <span class="preset-label">Proposal Scenario:</span>
      <button class="pill-btn ${state.releasePreset === 'uk_bnpl_rollout' ? 'active' : ''}" data-release-preset="uk_bnpl_rollout">UK BNPL Launch (Critical · 2-Person)</button>
      <button class="pill-btn ${state.releasePreset === 'jp_date_low' ? 'active' : ''}" data-release-preset="jp_date_low">JP Date Format Copy (Low Risk · 1-Person)</button>
      <button class="pill-btn ${state.releasePreset === 'silent_200' ? 'active' : ''}" data-release-preset="silent_200">Silent 200-OK Card (Auto-Rejected)</button>
    </div>
  </section>

  <section class="panel">
    <div class="panel-header">
      <div>
        <h2>Unpaywalled 10-State Release State Machine</h2>
        <p class="muted">Release <strong>${esc(release.release_id)}</strong> — ${esc(release.title)} · Risk: <span class="badge risk-${release.risk_tier}">${esc(release.risk_tier)}</span> · Two-Person Required: <strong>${release.requires_two_person_approval ? 'YES' : 'NO'}</strong></p>
      </div>
    </div>

    <div class="state-pipeline">
      ${RELEASE_STATES.map((st) => {
        const isCurrent = release.state === st;
        const isTerminalWarn = st === 'Rejected' || st === 'RolledBack';
        return `<div class="state-node ${isCurrent ? (isTerminalWarn ? 'current-warn' : 'current') : ''}">${esc(st)}</div>`;
      }).join('')}
    </div>

    ${
      state.governanceNotice
        ? `<div class="alert alert-${state.governanceNotice.kind}">${esc(state.governanceNotice.text)}</div>`
        : ''
    }

    <div class="action-bar">
      <button class="btn btn-primary" data-gov="validate" ${!allowed.includes('Validating') ? 'disabled' : ''}>1. Submit &rarr; Validating</button>
      <button class="btn btn-ghost" data-gov="agent-approve" ${release.state !== 'PendingReview' ? 'disabled' : ''}>Test Agent Approval (Must Block)</button>
      <button class="btn btn-primary" data-gov="approve-domain" ${release.state !== 'PendingReview' || Boolean(release.approvals.domain_owner) ? 'disabled' : ''}>2a. Domain Owner Sign-Off</button>
      <button class="btn btn-primary" data-gov="approve-region" ${release.state !== 'PendingReview' || !release.requires_two_person_approval || Boolean(release.approvals.regional_lead) ? 'disabled' : ''}>2b. Regional Lead Sign-Off</button>
      <button class="btn btn-primary" data-gov="rollout" ${!allowed.includes('Canary') ? 'disabled' : ''}>3. Rollout Canary (10%)</button>
      <button class="btn btn-pass" data-gov="canary-pass" ${release.state !== 'Canary' ? 'disabled' : ''}>4a. Canary Pass &rarr; Active</button>
      <button class="btn btn-danger" data-gov="canary-fail" ${release.state !== 'Canary' ? 'disabled' : ''}>4b. Inject Silent-200 Drop &rarr; Auto Rollback</button>
      <button class="btn btn-danger" data-gov="rollback" ${!allowed.includes('RolledBack') ? 'disabled' : ''}>Instant Snapshot Rollback</button>
      <button class="btn btn-ghost" data-gov="revise" ${!allowed.includes('Draft') ? 'disabled' : ''}>Revise &rarr; Draft</button>
    </div>

    <div class="approval-badges">
      <span>Domain Owner Approval: <strong>${esc(release.approvals.domain_owner?.actor_id ?? 'Pending')}</strong></span>
      <span>Regional Lead Approval: <strong>${release.requires_two_person_approval ? esc(release.approvals.regional_lead?.actor_id ?? 'Pending') : 'Not required (low risk)'}</strong></span>
      <span>Target Snapshot: <code class="mono">${esc(release.snapshot_hash.slice(0, 12))}</code></span>
      <span>Active Production Snapshot: <code class="mono">${esc(activeSnap?.snapshot_hash.slice(0, 12) ?? 'none')}</code></span>
      ${release.rollback_mttr_ms ? `<span class="badge risk-high">Rollback MTTR: ${release.rollback_mttr_ms}ms</span>` : ''}
    </div>
  </section>

  <div class="split-layout">
    <section class="panel">
      <div class="panel-header">
        <h2>Immutable Governance Audit Trail</h2>
      </div>
      <div class="audit-list">
        ${release.audit_trail
          .map(
            (ev) => `
            <div class="audit-item">
              <div class="audit-head">
                <span class="mono"><strong>${esc(ev.from ?? 'START')} &rarr; ${esc(ev.to)}</strong></span>
                <span class="badge">${esc(ev.actor_id)} (${esc(ev.actor_role)})</span>
              </div>
              <div class="audit-note">${esc(ev.note)}</div>
            </div>`,
          )
          .join('')}
      </div>
    </section>

    <section class="panel">
      <div class="panel-header">
        <div>
          <h2>Active Snapshot &rarr; OpenFeature / OFREP v1 Bridge</h2>
          <p class="muted">Zero vendor lock-in: live active snapshot compiled to standard OFREP evaluation JSON.</p>
        </div>
        <select data-select="ofrepViewCountry">
          ${ALL_COUNTRIES.map((c) => `<option value="${c}" ${state.ofrepViewCountry === c ? 'selected' : ''}>${c} Web</option>`).join('')}
        </select>
      </div>
      <div class="code-box">
        <pre>${esc(JSON.stringify(ofrepBulk, null, 2))}</pre>
      </div>
    </section>
  </div>`;
}

function render(): void {
  document.documentElement.setAttribute('data-theme', state.theme);
  const app = document.getElementById('app');
  if (!app) return;

  let body = '';
  switch (state.tab) {
    case 'explorer':
      body = renderExplorerTab();
      break;
    case 'diff':
      body = renderDiffTab();
      break;
    case 'linter':
      body = renderLinterTab();
      break;
    case 'release':
      body = renderReleaseTab();
      break;
  }

  app.innerHTML = `<div class="shell">${renderTopbar()}<main>${body}</main></div>`;
  bindEvents();
}

function bindEvents(): void {
  document.querySelectorAll<HTMLElement>('[data-tab]').forEach((el) => {
    el.addEventListener('click', () => {
      setTab(el.dataset.tab as TabId);
    });
  });

  document.querySelectorAll<HTMLElement>('[data-country]').forEach((el) => {
    el.addEventListener('click', () => {
      state.country = el.dataset.country as Exclude<CountryCode, 'GLOBAL'>;
      render();
    });
  });

  document.querySelectorAll<HTMLElement>('[data-channel]').forEach((el) => {
    el.addEventListener('click', () => {
      state.channel = el.dataset.channel as ChannelCode;
      render();
    });
  });

  document.querySelectorAll<HTMLSelectElement>('[data-select]').forEach((el) => {
    el.addEventListener('change', () => {
      const k = el.dataset.select!;
      if (k === 'industry') state.industry = el.value as IndustryCode;
      if (k === 'user_state') state.user_state = el.value as UserStateCode;
      if (k === 'domainFilter') state.domainFilter = el.value as 'all' | DomainName;
      if (k === 'scenario') state.scenario = el.value as DemoScenarioId;
      if (k === 'ofrepViewCountry') {
        state.ofrepViewCountry = el.value as Exclude<CountryCode, 'GLOBAL'>;
      }
      render();
    });
  });

  document.querySelectorAll<HTMLElement>('[data-select-key]').forEach((el) => {
    el.addEventListener('click', () => {
      state.selectedKey = el.dataset.selectKey!;
      render();
    });
  });

  document.querySelectorAll<HTMLElement>('[data-contract-tab]').forEach((el) => {
    el.addEventListener('click', () => {
      state.contractTab = el.dataset.contractTab as AppState['contractTab'];
      render();
    });
  });

  // Tab 2 events
  document.querySelectorAll<HTMLElement>('[data-diff-preset]').forEach((el) => {
    el.addEventListener('click', () => {
      const preset = el.dataset.diffPreset as AppState['diffPreset'];
      state.diffPreset = preset;
      state.editorError = null;
      state.selectedMatrixCellIdx = null;
      if (preset === 'promoted') {
        const res = promoteSharedCore(
          registry,
          baseline.rules,
          'commerce.refund.auto_approve_window_hours',
        );
        state.customDiffRules = res.updatedRules;
      } else if (preset !== 'custom') {
        state.customDiffRules = getDemoScenario(preset).rules;
      }
      render();
    });
  });

  document.querySelectorAll<HTMLSelectElement>('[data-editor]').forEach((el) => {
    el.addEventListener('change', () => {
      const k = el.dataset.editor!;
      if (k === 'editorKey') state.editorKey = el.value;
      if (k === 'editorDomain') state.editorDomain = el.value as DomainName;
      if (k === 'editorScopeLevel') {
        state.editorScopeLevel = el.value as AppState['editorScopeLevel'];
      }
    });
  });

  document.querySelectorAll<HTMLInputElement>('[data-editor-input]').forEach((el) => {
    el.addEventListener('input', () => {
      const k = el.dataset.editorInput!;
      if (k === 'editorScopeValue') state.editorScopeValue = el.value;
      if (k === 'editorValueText') state.editorValueText = el.value;
    });
  });

  document.querySelectorAll<HTMLElement>('[data-matrix-idx]').forEach((el) => {
    el.addEventListener('click', () => {
      state.selectedMatrixCellIdx = Number(el.dataset.matrixIdx);
      render();
    });
  });

  // Tab 3 events
  document.querySelectorAll<HTMLElement>('[data-linter-preset]').forEach((el) => {
    el.addEventListener('click', () => {
      const p = el.dataset.linterPreset as DemoScenarioId;
      state.linterScenario = p;
      state.linterRules = getDemoScenario(p).rules;
      state.customLinterNotice = null;
      render();
    });
  });

  document.querySelectorAll<HTMLElement>('[data-promote-key]').forEach((el) => {
    el.addEventListener('click', () => {
      const key = el.dataset.promoteKey!;
      const res = promoteSharedCore(registry, state.linterRules, key);
      if (res.promoted) {
        state.linterRules = res.updatedRules;
        state.customLinterNotice = `Promoted "${key}" across [${res.promoted.matching_markets.join(', ')}] into global core — retired ${res.promoted.matching_rule_ids.length} regional override(s).`;
        render();
      }
    });
  });

  // Tab 4 events
  document.querySelectorAll<HTMLElement>('[data-release-preset]').forEach((el) => {
    el.addEventListener('click', () => {
      const p = el.dataset.releasePreset as AppState['releasePreset'];
      state.releasePreset = p;
      const fresh = createInitialGovernanceEngine(p);
      state.govEngine = fresh.govEngine;
      state.activeReleaseId = fresh.activeReleaseId;
      state.governanceNotice = null;
      render();
    });
  });

  document.querySelectorAll<HTMLElement>('[data-gov]').forEach((el) => {
    el.addEventListener('click', () => {
      const action = el.dataset.gov!;
      try {
        switch (action) {
          case 'validate': {
            const rec = state.govEngine.submitAndValidate(state.activeReleaseId, {
              id: 'engineer.li',
              type: 'human',
              role: 'domain_owner',
              domain: 'commerce',
            });
            state.governanceNotice =
              rec.state === 'Rejected'
                ? { kind: 'error', text: `Rejected in Validating: ${rec.rejection_reason}` }
                : { kind: 'pass', text: `Passed static boundary linter -> ${rec.state}` };
            break;
          }
          case 'agent-approve': {
            state.govEngine.approve(state.activeReleaseId, {
              id: 'autonomous-agent-bot',
              type: 'agent',
              role: 'agent',
            });
            break;
          }
          case 'approve-domain': {
            const rec = state.govEngine.approve(state.activeReleaseId, {
              id: 'alice.commerce',
              type: 'human',
              role: 'domain_owner',
              domain: 'commerce',
            });
            state.governanceNotice = {
              kind: 'info',
              text:
                rec.state === 'Scheduled'
                  ? 'Low-risk single-person approval satisfied -> Scheduled.'
                  : 'Domain Owner approved. Awaiting distinct Regional Lead sign-off.',
            };
            break;
          }
          case 'approve-region': {
            state.govEngine.approve(state.activeReleaseId, {
              id: 'claire.eu',
              type: 'human',
              role: 'regional_lead',
              region: 'eu',
            });
            state.governanceNotice = {
              kind: 'pass',
              text: 'Two-person approval complete (alice.commerce + claire.eu) -> Scheduled.',
            };
            break;
          }
          case 'rollout': {
            state.govEngine.rolloutCanary(
              state.activeReleaseId,
              { id: 'sre.oncall', type: 'human', role: 'operator' },
              10,
            );
            state.governanceNotice = {
              kind: 'info',
              text: 'Canary live at 10% traffic; monitoring 5xx and HTTP-200 silent price drops.',
            };
            break;
          }
          case 'canary-pass': {
            state.govEngine.evaluateCanary(
              state.activeReleaseId,
              { id: 'sre.oncall', type: 'human', role: 'operator' },
              {
                http_5xx_rate: 0.0004,
                silent_200_price_drops: 0,
                attribution_drop_pct: 0.1,
                entitlement_mismatches: 0,
                canary_traffic_pct: 10,
              },
            );
            state.governanceNotice = {
              kind: 'pass',
              text: 'All Canary guardrails passed (0 silent-200 drops) -> Promoted to Active!',
            };
            break;
          }
          case 'canary-fail': {
            const rec = state.govEngine.evaluateCanary(
              state.activeReleaseId,
              { id: 'sre.oncall', type: 'human', role: 'operator' },
              {
                http_5xx_rate: 0.0003,
                silent_200_price_drops: 17,
                attribution_drop_pct: 4.5,
                entitlement_mismatches: 0,
                canary_traffic_pct: 10,
              },
            );
            state.governanceNotice = {
              kind: 'error',
              text: `Canary Guardrail Triggered (17 HTTP-200 silent price drops despite 0.03% 5xx) -> Deterministic Rollback in ${rec.rollback_mttr_ms}ms!`,
            };
            break;
          }
          case 'rollback': {
            const rec = state.govEngine.rollback(
              state.activeReleaseId,
              { id: 'sre.oncall', type: 'human', role: 'operator' },
              'Manual incident rollback',
            );
            state.governanceNotice = {
              kind: 'error',
              text: `Rolled back to immutable baseline snapshot in ${rec.rollback_mttr_ms}ms.`,
            };
            break;
          }
          case 'revise': {
            const clean = getDemoScenario('uk_bnpl_rollout').rules;
            state.govEngine.revise(state.activeReleaseId, clean, {
              id: 'engineer.li',
              type: 'human',
              role: 'domain_owner',
              domain: 'commerce',
            });
            state.governanceNotice = {
              kind: 'info',
              text: 'Reopened in Draft with clean rules.',
            };
            break;
          }
        }
      } catch (err) {
        state.governanceNotice = {
          kind: 'error',
          text: err instanceof Error ? err.message : String(err),
        };
      }
      render();
    });
  });

  // Global actions
  document.querySelectorAll<HTMLElement>('[data-action]').forEach((el) => {
    el.addEventListener('click', () => {
      const action = el.dataset.action!;
      if (action === 'toggle-theme') {
        state.theme = state.theme === 'light' ? 'dark' : 'light';
        render();
      } else if (action === 'reset-all') {
        state.scenario = 'baseline';
        state.country = 'UK';
        state.channel = 'web';
        state.diffPreset = 'uk_payment_narrowing';
        state.customDiffRules = getDemoScenario('uk_payment_narrowing').rules;
        state.linterScenario = 'shadow_tx';
        state.linterRules = getDemoScenario('shadow_tx').rules;
        state.customLinterNotice = null;
        const fresh = createInitialGovernanceEngine(state.releasePreset);
        state.govEngine = fresh.govEngine;
        state.activeReleaseId = fresh.activeReleaseId;
        state.governanceNotice = null;
        render();
      } else if (action === 'apply-live-edit') {
        try {
          const parsedVal = JSON.parse(state.editorValueText) as ConfigValue;
          state.editorError = null;
          state.diffPreset = 'custom';
          state.selectedMatrixCellIdx = null;
          const liveRule: ConfigRule = {
            id: `live-edit-${Date.now()}`,
            key: state.editorKey,
            author_domain: state.editorDomain,
            scope: {
              level: state.editorScopeLevel,
              value: state.editorScopeValue.trim() || 'global',
            },
            value: parsedVal,
            owner: `${state.editorDomain}-live-editor`,
            ttl_or_review_date: '2027-06-30',
            rationale: 'Live interactive blast-radius simulation rule.',
            hits_30d: 100,
          };
          state.customDiffRules = [...baseline.rules, liveRule];
        } catch (err) {
          state.editorError = `Invalid JSON value: ${err instanceof Error ? err.message : String(err)}`;
        }
        render();
      }
    });
  });
}

window.addEventListener('popstate', () => {
  state.tab = getTabFromUrl();
  render();
});

render();
