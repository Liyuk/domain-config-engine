import {
  ALL_CAMPAIGN_STAGES,
  ALL_CHANNELS,
  ALL_COUNTRIES,
  ALL_INDUSTRIES,
  ALL_USER_STATES,
  ALLOWED_TRANSITIONS,
  CONFIG_LAYERS,
  RELEASE_STATES,
  UI_DICT,
  computeBlastRadiusDiff,
  createDemoRegistry,
  evaluateOfrepBulk,
  evaluateOfrepKey,
  getCheckoutFaultPreset,
  getDemoScenario,
  lintConfiguration,
  localizeAction,
  localizeAuditNote,
  localizeBlastRadius,
  localizeDiagnostic,
  localizeDomain,
  localizeIndustry,
  localizeLayer,
  localizeLockReason,
  localizeMergeTraceNote,
  localizeReleaseState,
  localizeRiskTier,
  localizeScenarioTitle,
  localizeShadowReason,
  localizeUserState,
  projectToDomainConsumer,
  promoteSharedCore,
  ReleaseGovernanceEngine,
  resolveAllForContext,
  type CampaignStage,
  type ChannelCode,
  type CheckoutFaultId,
  type ConfigRule,
  type ConfigValue,
  type CountryCode,
  type DemoScenarioId,
  type DomainName,
  type IndustryCode,
  type MatrixCellDiff,
  type ReleaseRecord,
  type ResolvedConfigCell,
  type UiLang,
  type UserStateCode,
} from '../../src/index.ts';
import { renderOverviewTab } from './overview.ts';
import { DCE_CLI_GATE_SNIPPET, DCE_GITHUB_ACTION_YAML } from './pr-gate.ts';

type TabId = 'overview' | 'explorer' | 'guardrails' | 'release';

interface AppState {
  tab: TabId;
  lang: UiLang;
  theme: 'light' | 'dark';
  prGateOpen: boolean;
  copiedBlock: 'workflow' | 'cli' | null;
  // Tab 1: Live Checkout Sandbox
  sandboxCountry: Exclude<CountryCode, 'GLOBAL'>;
  sandboxChannel: ChannelCode;
  sandboxUserState: UserStateCode;
  sandboxCampaignStage: CampaignStage;
  sandboxPayMethod: string;
  sandboxFault: CheckoutFaultId | null;
  // Tab 2: Explorer (Config Matrix & PR Diff)
  scenario: DemoScenarioId;
  country: Exclude<CountryCode, 'GLOBAL'>;
  channel: ChannelCode;
  industry: IndustryCode;
  user_state: UserStateCode;
  campaign_stage: CampaignStage;
  domainFilter: 'all' | DomainName;
  selectedKey: string;
  contractTab: 'provenance' | 'contract' | 'ofrep';
  // Tab 3: Guardrails & Blast-Radius
  guardrailPreset: DemoScenarioId | 'promoted' | 'custom';
  guardrailRules: ConfigRule[];
  selectedMatrixCellIdx: number | null;
  editorKey: string;
  editorDomain: DomainName;
  editorScopeLevel: 'global' | 'region' | 'country' | 'channel';
  editorScopeValue: string;
  editorValueText: string;
  editorError: string | null;
  guardrailNotice: string | null;
  // Tab 4: Release & OFREP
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
  lang: UiLang,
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
    title = UI_DICT[lang].release.jpLowTitle;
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
  if (raw === 'overview' || raw === 'explorer' || raw === 'guardrails' || raw === 'release') {
    return raw;
  }
  if (raw === 'diff' || raw === 'linter') {
    return 'guardrails';
  }
  return 'overview';
}

function getLangFromUrl(): UiLang {
  const params = new URLSearchParams(window.location.search);
  return params.get('lang') === 'zh' ? 'zh' : 'en';
}

const initialLang = getLangFromUrl();
const initialGov = createInitialGovernanceEngine('uk_bnpl_rollout', initialLang);
const initialGuardrailScenario = getDemoScenario('silent_200');

const state: AppState = {
  tab: getTabFromUrl(),
  lang: initialLang,
  theme: 'light',
  prGateOpen: false,
  copiedBlock: null,
  sandboxCountry: 'JP',
  sandboxChannel: 'app',
  sandboxUserState: 'anonymous',
  sandboxCampaignStage: 'baseline',
  sandboxPayMethod: 'card',
  sandboxFault: null,
  scenario: 'baseline',
  country: 'UK',
  channel: 'web',
  industry: 'retail',
  user_state: 'anonymous',
  campaign_stage: 'baseline',
  domainFilter: 'all',
  selectedKey: 'commerce.payment.allowed_methods',
  contractTab: 'provenance',
  guardrailPreset: 'silent_200',
  guardrailRules: initialGuardrailScenario.rules,
  selectedMatrixCellIdx: null,
  editorKey: 'presentation.product_card.fields',
  editorDomain: 'commerce',
  editorScopeLevel: 'channel',
  editorScopeValue: 'web',
  editorValueText: '["title", "rating", "seller_badge"]',
  editorError: null,
  guardrailNotice: null,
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

function syncUrl(): void {
  const url = new URL(window.location.href);
  url.searchParams.set('tab', state.tab);
  url.searchParams.set('lang', state.lang);
  window.history.replaceState({}, '', url.toString());
}

function setTab(tab: TabId): void {
  state.tab = tab;
  syncUrl();
  render();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function setLang(lang: UiLang): void {
  state.lang = lang;
  syncUrl();
  render();
}

function renderTopbar(): string {
  const t = UI_DICT[state.lang];
  return `
  <div class="masthead">
    <div class="masthead-inner">
      <header class="topbar">
        <div class="brand">
          <div class="brand-title-row">
            <span class="brand-logo">DCE</span>
            <div>
              <h1>domain-config-engine <span class="version-pill">v1.3.0</span></h1>
              <p class="subtitle">${esc(t.subtitle)}</p>
            </div>
          </div>
        </div>
        <div class="top-actions">
          <button class="btn btn-pr-gate" data-action="open-pr-gate">${esc(t.prGate.openBtn)}</button>
          <a class="btn btn-masthead" href="https://github.com/Liyuk/domain-config-engine" target="_blank" rel="noopener">${esc(t.githubRepo)}</a>
          <button class="btn btn-masthead lang-btn" data-action="toggle-lang" aria-label="Toggle language">
            <span class="${state.lang === 'zh' ? 'lang-active' : 'lang-inactive'}">中文</span> / <span class="${state.lang === 'en' ? 'lang-active' : 'lang-inactive'}">EN</span>
          </button>
          <button class="btn btn-masthead" data-action="toggle-theme">${esc(state.theme === 'light' ? t.darkMode : t.lightMode)}</button>
          <button class="btn btn-masthead" data-action="reset-all">${esc(t.resetDemo)}</button>
        </div>
      </header>
    </div>
  </div>
  <div class="tabs-bar">
    <div class="tabs-bar-inner">
      <nav class="tabs" role="tablist" aria-label="${esc(t.navAriaLabel)}">
        <button class="tab-btn ${state.tab === 'overview' ? 'active' : ''}" data-tab="overview" role="tab" aria-selected="${state.tab === 'overview'}">${esc(t.tabs.overview)}</button>
        <button class="tab-btn ${state.tab === 'explorer' ? 'active' : ''}" data-tab="explorer" role="tab" aria-selected="${state.tab === 'explorer'}">${esc(t.tabs.explorer)}</button>
        <button class="tab-btn ${state.tab === 'guardrails' ? 'active' : ''}" data-tab="guardrails" role="tab" aria-selected="${state.tab === 'guardrails'}">${esc(t.tabs.guardrails)}</button>
        <button class="tab-btn ${state.tab === 'release' ? 'active' : ''}" data-tab="release" role="tab" aria-selected="${state.tab === 'release'}">${esc(t.tabs.release)}</button>
      </nav>
    </div>
  </div>`;
}

function renderPrGateModal(): string {
  if (!state.prGateOpen) return '';
  const p = UI_DICT[state.lang].prGate;
  return `
  <div class="modal-backdrop" data-action="close-pr-gate">
    <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="pr-gate-title" data-stop-propagation="true">
      <div class="modal-head">
        <div>
          <span class="badge strategy-restricted_intersect">GitOps Policy Spec</span>
          <h2 id="pr-gate-title">${esc(p.modalTitle)}</h2>
          <p class="muted">${esc(p.modalSubtitle)}</p>
        </div>
        <button class="btn btn-ghost modal-close" data-action="close-pr-gate" aria-label="${esc(p.closeBtn)}">&times;</button>
      </div>
      <div class="modal-body">
        <section class="snippet-card">
          <div class="snippet-head">
            <div>
              <h3>${esc(p.workflowTitle)}</h3>
              <span class="mono snippet-path">${esc(p.workflowPath)}</span>
            </div>
            <button class="btn btn-primary" data-copy-snippet="workflow">${esc(state.copiedBlock === 'workflow' ? p.copiedBtn : p.copyWorkflowBtn)}</button>
          </div>
          <p class="muted">${esc(p.workflowDesc)}</p>
          <pre class="snippet-pre">${esc(DCE_GITHUB_ACTION_YAML)}</pre>
        </section>

        <section class="snippet-card">
          <div class="snippet-head">
            <div>
              <h3>${esc(p.cliTitle)}</h3>
            </div>
            <button class="btn btn-primary" data-copy-snippet="cli">${esc(state.copiedBlock === 'cli' ? p.copiedBtn : p.copyCliBtn)}</button>
          </div>
          <p class="muted">${esc(p.cliDesc)}</p>
          <pre class="snippet-pre">${esc(DCE_CLI_GATE_SNIPPET)}</pre>
        </section>
      </div>
    </div>
  </div>`;
}

function renderExplorerTab(): string {
  const t = UI_DICT[state.lang].explorer;
  const scenarioObj = getDemoScenario(state.scenario);
  const snapshot = resolveAllForContext(registry, scenarioObj.rules, {
    country: state.country,
    channel: state.channel,
    industry: state.industry,
    user_state: state.user_state,
    campaign_stage: state.campaign_stage,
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

  const scenarioOptions: DemoScenarioId[] = [
    'baseline',
    'uk_payment_narrowing',
    'uk_bnpl_rollout',
    'silent_200',
    'shadow_tx',
    'cross_domain',
  ];

  const groupedHtml = CONFIG_LAYERS.map((layer) => {
    const items = visibleCells.filter((c) => c.layer === layer);
    if (items.length === 0) return '';
    return `
      <div class="layer-group">
        <div class="layer-group-header">
          <span class="layer-pill layer-${layer}">${esc(localizeLayer(layer, state.lang))}</span>
          <span class="muted">${items.length} ${esc(t.keyUnit)}</span>
        </div>
        <div class="table-wrap">
          <table class="config-table">
            <thead>
              <tr>
                <th>${esc(t.colKey)}</th>
                <th>${esc(t.colDomain)}</th>
                <th>${esc(t.colStrategy)}</th>
                <th>${esc(t.colBlast)}</th>
                <th>${esc(t.colValue)}</th>
                <th>${esc(t.colScope)}</th>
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
                        ${hasWarning ? `<span class="mini-flag">${esc(t.guardrailTriggered)}</span>` : ''}
                      </td>
                      <td><span class="badge domain-${cell.owning_domain}">${esc(localizeDomain(cell.owning_domain, state.lang))}</span></td>
                      <td><span class="badge strategy-${cell.merge_strategy}">${esc(cell.merge_strategy)}</span></td>
                      <td><span class="badge risk-${cell.risk_tier}">${esc(localizeBlastRadius(cell.blast_radius, state.lang))}</span></td>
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
        <label>${esc(t.market)}</label>
        <div class="pill-group">
          ${ALL_COUNTRIES.map(
            (c) => `<button class="pill-btn ${state.country === c ? 'active' : ''}" data-country="${c}">${c}</button>`,
          ).join('')}
        </div>
      </div>
      <div class="control-group">
        <label>${esc(t.channel)}</label>
        <div class="pill-group">
          ${ALL_CHANNELS.map(
            (ch) => `<button class="pill-btn ${state.channel === ch ? 'active' : ''}" data-channel="${ch}">${ch.toUpperCase()}</button>`,
          ).join('')}
        </div>
      </div>
      <div class="control-group">
        <label>${esc(t.industry)}</label>
        <select data-select="industry">
          ${ALL_INDUSTRIES.map((i) => `<option value="${i}" ${state.industry === i ? 'selected' : ''}>${esc(localizeIndustry(i, state.lang))}</option>`).join('')}
        </select>
      </div>
      <div class="control-group">
        <label>${esc(t.userState)}</label>
        <select data-select="user_state">
          ${ALL_USER_STATES.map((u) => `<option value="${u}" ${state.user_state === u ? 'selected' : ''}>${esc(localizeUserState(u, state.lang))}</option>`).join('')}
        </select>
      </div>
      <div class="control-group">
        <label>${esc(t.campaignStage)}</label>
        <select data-select="campaign_stage">
          ${ALL_CAMPAIGN_STAGES.map((st) => `<option value="${st}" ${state.campaign_stage === st ? 'selected' : ''}>${esc(st)}</option>`).join('')}
        </select>
      </div>
      <div class="control-group">
        <label>${esc(t.domain)}</label>
        <select data-select="domainFilter">
          <option value="all" ${state.domainFilter === 'all' ? 'selected' : ''}>${esc(t.allDomains)}</option>
          <option value="commerce" ${state.domainFilter === 'commerce' ? 'selected' : ''}>${esc(localizeDomain('commerce', state.lang))}</option>
          <option value="search" ${state.domainFilter === 'search' ? 'selected' : ''}>${esc(localizeDomain('search', state.lang))}</option>
          <option value="growth" ${state.domainFilter === 'growth' ? 'selected' : ''}>${esc(localizeDomain('growth', state.lang))}</option>
          <option value="operations" ${state.domainFilter === 'operations' ? 'selected' : ''}>${esc(localizeDomain('operations', state.lang))}</option>
          <option value="content" ${state.domainFilter === 'content' ? 'selected' : ''}>${esc(localizeDomain('content', state.lang))}</option>
        </select>
      </div>
      <div class="control-group grow">
        <label>${esc(t.scenario)}</label>
        <select data-select="scenario">
          ${scenarioOptions
            .map(
              (id) =>
                `<option value="${id}" ${state.scenario === id ? 'selected' : ''}>${esc(localizeScenarioTitle(id, state.lang))}</option>`,
            )
            .join('')}
        </select>
      </div>
    </div>
  </section>

  <section class="kpi-grid">
    <div class="kpi-card">
      <div class="kpi-label">${esc(t.kpiContextLabel)}</div>
      <div class="kpi-value mono">${esc(snapshot.runtime_context.region.toUpperCase())}/${esc(snapshot.runtime_context.country)} · ${esc(snapshot.runtime_context.channel)}</div>
      <div class="kpi-sub mono">sha256: ${esc(snapshot.runtime_context.context_hash.slice(0, 16))}</div>
    </div>
    <div class="kpi-card ${lint.passed ? 'kpi-pass' : 'kpi-fail'}">
      <div class="kpi-label">${esc(t.kpiLinterLabel)}</div>
      <div class="kpi-value">${lint.passed ? esc(t.pass) : esc(t.fail)} (${lint.error_count} ${esc(t.errShort)} / ${lint.warning_count} ${esc(t.warnShort)})</div>
      <div class="kpi-sub">${esc(t.kpiLinterSub)}</div>
    </div>
    <div class="kpi-card ${lint.scorecard.max_explanation_cost > 20 ? 'kpi-fail' : 'kpi-pass'}">
      <div class="kpi-label">${esc(t.kpiCostLabel)}</div>
      <div class="kpi-value">${lint.scorecard.max_explanation_cost} / 20</div>
      <div class="kpi-sub">${esc(lint.scorecard.max_explanation_cost > 20 ? t.kpiCostBad : t.kpiCostOk)}</div>
    </div>
    <div class="kpi-card ${lint.scorecard.silent_200_risks > 0 ? 'kpi-fail' : 'kpi-pass'}">
      <div class="kpi-label">${esc(t.kpiSilentLabel)}</div>
      <div class="kpi-value">${lint.scorecard.silent_200_risks} ${esc(t.cellUnit)}</div>
      <div class="kpi-sub">${esc(lint.scorecard.silent_200_risks > 0 ? t.kpiSilentBad : t.kpiSilentOk)}</div>
    </div>
    <div class="kpi-card kpi-info">
      <div class="kpi-label">${esc(t.kpiPromoLabel)}</div>
      <div class="kpi-value">${lint.scorecard.shared_core_promotion_ready} ${esc(t.keyUnit)}</div>
      <div class="kpi-sub">${esc(t.kpiPromoSub(lint.scorecard.regional_override_count))}</div>
    </div>
  </section>

  <div class="split-layout">
    <div class="panel">
      <div class="panel-header">
        <div>
          <h2>${esc(t.snapshotTitle)}</h2>
          <p class="muted">${esc(t.snapshotSub)}</p>
        </div>
      </div>
      ${groupedHtml}
    </div>

    <aside class="panel inspector-panel">
      <div class="panel-header">
        <div>
          <span class="badge layer-${selectedCell.layer}">${esc(localizeLayer(selectedCell.layer, state.lang))}</span>
          <h2 class="mono inspector-title">${esc(selectedCell.key)}</h2>
          <p class="muted">${esc(t.ownerLabel)}: <strong>${esc(selectedCell.effective_owner)}</strong> · ${esc(t.domainLabel)}: <strong>${esc(localizeDomain(selectedCell.owning_domain, state.lang))}</strong> · ${esc(t.ttlLabel)}: <span class="mono">${esc(selectedCell.ttl_or_review_date)}</span></p>
        </div>
      </div>

      <div class="resolved-hero">
        <div class="resolved-label">${esc(t.effectiveLabel)} (${esc(selectedCell.merge_strategy)})</div>
        <div class="resolved-value mono">${esc(formatVal(selectedCell.value))}</div>
        <div class="resolved-meta">
          <span>${esc(t.winningScopeLabel)}: <strong class="mono">${esc(selectedCell.sourceProvenance.winning_scope_label)}</strong></span>
          <span>${esc(t.blastRadiusLabel)}: <strong class="badge risk-${selectedCell.risk_tier}">${esc(localizeBlastRadius(selectedCell.blast_radius, state.lang))} (${esc(localizeRiskTier(selectedCell.risk_tier, state.lang))})</strong></span>
        </div>
      </div>

      ${
        selectedCell.sourceProvenance.blocked_additions.length > 0
          ? `<div class="alert alert-warn">
              <strong>${esc(t.blockedExpansionTitle)}</strong> ${esc(t.blockedExpansionBody(selectedCell.sourceProvenance.blocked_additions.join(', ')))}
            </div>`
          : ''
      }
      ${
        selectedCell.sourceProvenance.lock_reason
          ? `<div class="alert alert-info">
              <strong>${esc(t.lockedFloorTitle)}</strong> ${esc(localizeLockReason(selectedCell.sourceProvenance.lock_reason, state.lang))}
            </div>`
          : ''
      }

      <div class="subtabs">
        <button class="subtab-btn ${state.contractTab === 'provenance' ? 'active' : ''}" data-contract-tab="provenance">${esc(t.subtabProvenance)}</button>
        <button class="subtab-btn ${state.contractTab === 'contract' ? 'active' : ''}" data-contract-tab="contract">${esc(t.subtabContract)}</button>
        <button class="subtab-btn ${state.contractTab === 'ofrep' ? 'active' : ''}" data-contract-tab="ofrep">${esc(t.subtabOfrep)}</button>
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
                      <span class="badge action-badge-${step.action}">${esc(localizeAction(step.action, state.lang))}</span>
                    </div>
                    <div class="step-body">
                      <div class="step-io"><span class="muted">${esc(t.inputLabel)}:</span> <code>${esc(formatVal(step.input_value))}</code></div>
                      <div class="step-io"><span class="muted">${esc(t.resultLabel)}:</span> <code>${esc(formatVal(step.resulting_value))}</code></div>
                      <div class="step-note">${esc(localizeMergeTraceNote(step, state.lang))}</div>
                    </div>
                  </div>`,
                )
                .join('')}
            </div>
            ${
              selectedCell.sourceProvenance.shadowed_values.length > 0
                ? `<div class="shadowed-box">
                    <h4>${esc(t.shadowedTitle)}</h4>
                    <ul>
                      ${selectedCell.sourceProvenance.shadowed_values
                        .map(
                          (sv) =>
                            `<li><span class="mono">${esc(sv.scope_label)}</span> = <code>${esc(formatVal(sv.value))}</code> — ${esc(localizeShadowReason(sv, state.lang))}</li>`,
                        )
                        .join('')}
                    </ul>
                  </div>`
                : ''
            }`
          : state.contractTab === 'contract'
            ? `<div class="code-box">
                <p class="muted">${esc(t.contractIntro)}</p>
                <pre>${esc(JSON.stringify(contractDto, null, 2))}</pre>
              </div>`
            : `<div class="code-box">
                <p class="muted">${esc(t.ofrepIntro)}</p>
                <pre>${esc(JSON.stringify(ofrepFlag, null, 2))}</pre>
              </div>`
      }
    </aside>
  </div>`;
}

function renderGuardrailsTab(): string {
  const g = UI_DICT[state.lang].guardrails;
  const diff = computeBlastRadiusDiff(registry, baseline.rules, state.guardrailRules);
  const report = lintConfiguration(registry, state.guardrailRules);
  const topCosts = [...report.explanation_costs]
    .sort((a, b) => b.total_score - a.total_score)
    .slice(0, 8);

  const countries = ALL_COUNTRIES;
  const columns: { industry: IndustryCode; channel: ChannelCode; label: string }[] = [
    { industry: 'retail', channel: 'app', label: g.colColumns[0]! },
    { industry: 'retail', channel: 'web', label: g.colColumns[1]! },
    { industry: 'digital_goods', channel: 'app', label: g.colColumns[2]! },
    { industry: 'digital_goods', channel: 'web', label: g.colColumns[3]! },
    { industry: 'b2b', channel: 'app', label: g.colColumns[4]! },
    { industry: 'b2b', channel: 'web', label: g.colColumns[5]! },
  ];

  const selectedCellDiff: MatrixCellDiff | null =
    state.selectedMatrixCellIdx !== null
      ? (diff.cells[state.selectedMatrixCellIdx] ?? null)
      : diff.cells.find((c) => c.changed) ?? null;

  const presetKeys: Array<keyof typeof g.presetLabels> = [
    'silent_200',
    'shadow_tx',
    'uk_payment_narrowing',
    'cross_domain',
    'uk_bnpl_rollout',
    'promoted',
    'baseline',
  ];

  return `
  <section class="panel controls-panel">
    <div class="preset-bar">
      <span class="preset-label">${esc(g.presetsLabel)}</span>
      ${presetKeys
        .map(
          (pk) =>
            `<button class="pill-btn ${state.guardrailPreset === pk ? 'active' : ''}" data-guardrail-preset="${pk}">${esc(g.presetLabels[pk])}</button>`,
        )
        .join('')}
    </div>

    <div class="editor-grid">
      <div class="control-group">
        <label>${esc(g.editorKey)}</label>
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
        <label>${esc(g.editorDomain)}</label>
        <select data-editor="editorDomain">
          <option value="commerce" ${state.editorDomain === 'commerce' ? 'selected' : ''}>commerce</option>
          <option value="search" ${state.editorDomain === 'search' ? 'selected' : ''}>search</option>
          <option value="growth" ${state.editorDomain === 'growth' ? 'selected' : ''}>growth</option>
          <option value="operations" ${state.editorDomain === 'operations' ? 'selected' : ''}>operations</option>
          <option value="content" ${state.editorDomain === 'content' ? 'selected' : ''}>content</option>
        </select>
      </div>
      <div class="control-group">
        <label>${esc(g.editorScope)}</label>
        <div class="inline-pair">
          <select data-editor="editorScopeLevel">
            <option value="global" ${state.editorScopeLevel === 'global' ? 'selected' : ''}>global</option>
            <option value="region" ${state.editorScopeLevel === 'region' ? 'selected' : ''}>region</option>
            <option value="country" ${state.editorScopeLevel === 'country' ? 'selected' : ''}>country</option>
            <option value="channel" ${state.editorScopeLevel === 'channel' ? 'selected' : ''}>channel</option>
          </select>
          <input type="text" data-editor-input="editorScopeValue" value="${esc(state.editorScopeValue)}" placeholder="${esc(g.editorScopePlaceholder)}">
        </div>
      </div>
      <div class="control-group grow">
        <label>${esc(g.editorValue)}</label>
        <input type="text" class="mono" data-editor-input="editorValueText" value="${esc(state.editorValueText)}">
      </div>
      <div class="control-group align-end">
        <button class="btn btn-primary" data-action="apply-live-edit">${esc(g.simulateBtn)}</button>
      </div>
    </div>
    ${state.editorError ? `<div class="alert alert-fail">${esc(state.editorError)}</div>` : ''}
    ${state.guardrailNotice ? `<div class="alert alert-pass">${esc(state.guardrailNotice)}</div>` : ''}
  </section>

  <section class="kpi-grid">
    <div class="kpi-card ${diff.changed_cells > 0 ? 'kpi-info' : ''}">
      <div class="kpi-label">${esc(g.kpiImpacted)}</div>
      <div class="kpi-value">${diff.changed_cells} / ${diff.total_cells}</div>
      <div class="kpi-sub">${esc(g.kpiImpactedSub)}</div>
    </div>
    <div class="kpi-card ${diff.critical_cells_touched > 0 ? 'kpi-warn' : 'kpi-pass'}">
      <div class="kpi-label">${esc(g.kpiCritical)}</div>
      <div class="kpi-value">${diff.critical_cells_touched}</div>
      <div class="kpi-sub">${esc(g.kpiCriticalSub(diff.high_cells_touched))}</div>
    </div>
    <div class="kpi-card ${diff.silent_200_count > 0 ? 'kpi-fail' : 'kpi-pass'}">
      <div class="kpi-label">${esc(g.kpiSilent)}</div>
      <div class="kpi-value">${diff.silent_200_count}</div>
      <div class="kpi-sub">${esc(diff.silent_200_count > 0 ? g.kpiSilentBad : g.kpiSilentOk)}</div>
    </div>
    <div class="kpi-card ${report.passed ? 'kpi-pass' : 'kpi-fail'}">
      <div class="kpi-label">${esc(g.kpiGate)}</div>
      <div class="kpi-value">${report.passed ? esc(g.kpiGateApproved) : esc(g.kpiGateBlocked(report.error_count))}</div>
      <div class="kpi-sub">${esc(g.kpiGateSub(diff.affected_markets.join(', ') || (state.lang === 'zh' ? '无' : 'none')))}</div>
    </div>
    <div class="kpi-card ${report.scorecard.max_explanation_cost > 20 ? 'kpi-fail' : 'kpi-pass'}">
      <div class="kpi-label">${esc(g.kpiCostLabel)}</div>
      <div class="kpi-value">${report.scorecard.max_explanation_cost} / 20</div>
      <div class="kpi-sub">${esc(report.scorecard.max_explanation_cost > 20 ? g.kpiCostBad : g.kpiCostOk)}</div>
    </div>
  </section>

  <section class="panel">
    <div class="panel-header">
      <div>
        <h2>${esc(g.matrixTitle)}</h2>
        <p class="muted">${esc(g.matrixSub)}</p>
      </div>
    </div>
    <div class="table-wrap">
      <table class="matrix-table">
        <thead>
          <tr>
            <th>${esc(g.colMarket)}</th>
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
                        ? g.statusSilent200
                        : cell.changed
                          ? g.statusDiff(cell.key_diffs.length, localizeRiskTier(cell.highest_risk_tier, state.lang))
                          : g.statusUnchanged;
                    const firstBadge =
                      cell.key_diffs[0]?.blocked_additions.length
                        ? g.badgeBlockedExp
                        : cell.key_diffs[0]?.lock_reason
                          ? g.badgeFloorClamped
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
            <h2>${esc(g.detailTitle)}: ${esc(selectedCellDiff.context.country)} / ${esc(localizeIndustry(selectedCellDiff.context.industry, state.lang))} / ${esc(selectedCellDiff.context.channel.toUpperCase())}</h2>
          </div>
          ${
            selectedCellDiff.silent_200_errors.length > 0
              ? `<div class="alert alert-fail">${selectedCellDiff.silent_200_errors.map(esc).join('<br>')}</div>`
              : ''
          }
          ${
            selectedCellDiff.key_diffs.length === 0
              ? `<p class="muted">${esc(g.detailNoDiff)}</p>`
              : `<div class="table-wrap"><table class="config-table">
                  <thead>
                    <tr>
                      <th>${esc(g.colDiffKey)}</th>
                      <th>${esc(g.colDiffRisk)}</th>
                      <th>${esc(g.colDiffBefore)}</th>
                      <th>${esc(g.colDiffAfter)}</th>
                      <th>${esc(g.colDiffNotes)}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${selectedCellDiff.key_diffs
                      .map(
                        (kd) => `
                        <tr class="diff-row">
                          <td class="mono key-cell">${esc(kd.key)}</td>
                          <td><span class="badge risk-${kd.risk_tier}">${esc(localizeBlastRadius(kd.blast_radius, state.lang))}</span></td>
                          <td class="mono val-before"><div class="diff-chip diff-del"><span class="diff-sign">-</span><div><code>${esc(formatVal(kd.before))}</code><div class="muted">${esc(kd.winning_scope_before)}</div></div></div></td>
                          <td class="mono val-after"><div class="diff-chip diff-add"><span class="diff-sign">+</span><div><code>${esc(formatVal(kd.after))}</code><div class="muted">${esc(kd.winning_scope_after)}</div></div></div></td>
                          <td>
                            ${kd.blocked_additions.length > 0 ? `<div class="badge risk-critical">${esc(g.noteBlockedExp(kd.blocked_additions.join(', ')))}</div>` : ''}
                            ${kd.lock_reason ? `<div class="badge strategy-locked_floor">${esc(localizeLockReason(kd.lock_reason, state.lang))}</div>` : ''}
                            ${kd.blocked_additions.length === 0 && !kd.lock_reason ? `<span class="badge diff-mod-badge">${esc(g.noteCleanDiff)}</span>` : ''}
                          </td>
                        </tr>`,
                      )
                      .join('')}
                  </tbody>
                </table></div>`
          }
        </section>`
      : ''
  }

  <div class="split-layout">
    <section class="panel">
      <div class="panel-header">
        <div>
          <h2>${esc(g.linterTitle)}</h2>
          <p class="muted">${esc(g.linterSub)}</p>
        </div>
        <button class="btn btn-indigo-outline" data-action="open-pr-gate">${esc(UI_DICT[state.lang].prGate.openBtn)}</button>
      </div>
      <div class="diag-list">
        ${report.diagnostics
          .map((d) => {
            const loc = localizeDiagnostic(d, state.lang);
            return `
            <div class="diag-card sev-${d.severity}">
              <div class="diag-head">
                <span class="badge sev-badge-${d.severity}">${d.severity.toUpperCase()}</span>
                <strong class="mono">${esc(d.code)}</strong>
                <span class="mono muted">${esc(d.key)}</span>
                ${d.triage_target ? `<span class="badge triage-badge">${esc(g.triageLabel)} ${esc(d.triage_target)}</span>` : ''}
              </div>
              <p class="diag-msg">${esc(loc.message)}</p>
              <p class="diag-fix"><strong>${esc(g.remediationLabel)}</strong> ${esc(loc.remediation)}</p>
            </div>`;
          })
          .join('')}
      </div>
    </section>

    <aside class="panel">
      <div class="panel-header">
        <div>
          <h2>${esc(g.costTitle)}</h2>
          <p class="muted">${esc(g.costSub)}</p>
        </div>
      </div>
      <div class="table-wrap">
        <table class="config-table">
          <thead>
            <tr>
              <th>${esc(g.colRuleId)}</th>
              <th>${esc(g.colDepth)}</th>
              <th>${esc(g.colXDom)}</th>
              <th>${esc(g.colExpr)}</th>
              <th>${esc(g.colTotal)}</th>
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
          <h3>${esc(g.promoTitle)}</h3>
          <p class="muted">${esc(g.promoSub)}</p>
        </div>
      </div>
      ${
        report.promotion_candidates.length === 0
          ? `<p class="muted">${esc(g.promoEmpty)}</p>`
          : report.promotion_candidates
              .map(
                (cand) => `
                <div class="promo-card">
                  <div class="mono"><strong>${esc(cand.key)}</strong> = <code>${esc(formatVal(cand.value))}</code></div>
                  <div class="muted">${esc(g.promoMarkets(cand.matching_markets.length, cand.matching_markets.join(', ')))}</div>
                  <button class="btn btn-primary btn-sm" data-promote-key="${esc(cand.key)}">${esc(g.promoBtn)}</button>
                </div>`,
              )
              .join('')
      }
    </aside>
  </div>`;
}

function renderReleaseTab(): string {
  const r = UI_DICT[state.lang].release;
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
      <span class="preset-label">${esc(r.presetsLabel)}</span>
      <button class="pill-btn ${state.releasePreset === 'uk_bnpl_rollout' ? 'active' : ''}" data-release-preset="uk_bnpl_rollout">${esc(r.presetLabels.uk_bnpl_rollout)}</button>
      <button class="pill-btn ${state.releasePreset === 'jp_date_low' ? 'active' : ''}" data-release-preset="jp_date_low">${esc(r.presetLabels.jp_date_low)}</button>
      <button class="pill-btn ${state.releasePreset === 'silent_200' ? 'active' : ''}" data-release-preset="silent_200">${esc(r.presetLabels.silent_200)}</button>
    </div>
  </section>

  <section class="panel">
    <div class="panel-header">
      <div>
        <h2>${esc(r.title)}</h2>
        <p class="muted">${esc(r.releaseLabel)} <strong>${esc(release.release_id)}</strong> — ${esc(release.title)} · ${esc(r.riskLabel)} <span class="badge risk-${release.risk_tier}">${esc(localizeRiskTier(release.risk_tier, state.lang))}</span> · ${esc(r.twoPersonLabel)} <strong>${release.requires_two_person_approval ? esc(r.yes) : esc(r.no)}</strong></p>
      </div>
    </div>

    <div class="state-pipeline">
      ${RELEASE_STATES.map((st) => {
        const isCurrent = release.state === st;
        const isTerminalWarn = st === 'Rejected' || st === 'RolledBack';
        return `<div class="state-node ${isCurrent ? (isTerminalWarn ? 'current-warn' : 'current') : ''}">${esc(localizeReleaseState(st, state.lang))}</div>`;
      }).join('')}
    </div>

    ${
      state.governanceNotice
        ? `<div class="alert alert-${state.governanceNotice.kind}">${esc(state.governanceNotice.text)}</div>`
        : ''
    }

    <div class="action-bar">
      <button class="btn btn-primary" data-gov="validate" ${!allowed.includes('Validating') ? 'disabled' : ''}>${esc(r.btnValidate)}</button>
      <button class="btn btn-ghost" data-gov="agent-approve" ${release.state !== 'PendingReview' ? 'disabled' : ''}>${esc(r.btnAgentApprove)}</button>
      <button class="btn btn-primary" data-gov="approve-domain" ${release.state !== 'PendingReview' || Boolean(release.approvals.domain_owner) ? 'disabled' : ''}>${esc(r.btnApproveDomain)}</button>
      <button class="btn btn-primary" data-gov="approve-region" ${release.state !== 'PendingReview' || !release.requires_two_person_approval || Boolean(release.approvals.regional_lead) ? 'disabled' : ''}>${esc(r.btnApproveRegion)}</button>
      <button class="btn btn-primary" data-gov="rollout" ${!allowed.includes('Canary') ? 'disabled' : ''}>${esc(r.btnRollout)}</button>
      <button class="btn btn-pass" data-gov="canary-pass" ${release.state !== 'Canary' ? 'disabled' : ''}>${esc(r.btnCanaryPass)}</button>
      <button class="btn btn-danger" data-gov="canary-fail" ${release.state !== 'Canary' ? 'disabled' : ''}>${esc(r.btnCanaryFail)}</button>
      <button class="btn btn-danger" data-gov="rollback" ${!allowed.includes('RolledBack') ? 'disabled' : ''}>${esc(r.btnRollback)}</button>
      <button class="btn btn-ghost" data-gov="revise" ${!allowed.includes('Draft') ? 'disabled' : ''}>${esc(r.btnRevise)}</button>
    </div>

    <div class="approval-badges">
      <span>${esc(r.domainApprovalLabel)} <strong>${esc(release.approvals.domain_owner?.actor_id ?? r.pending)}</strong></span>
      <span>${esc(r.regionalApprovalLabel)} <strong>${release.requires_two_person_approval ? esc(release.approvals.regional_lead?.actor_id ?? r.pending) : esc(r.notRequiredLow)}</strong></span>
      <span>${esc(r.targetSnapshot)} <code class="mono">${esc(release.snapshot_hash.slice(0, 12))}</code></span>
      <span>${esc(r.activeSnapshot)} <code class="mono">${esc(activeSnap?.snapshot_hash.slice(0, 12) ?? r.none)}</code></span>
      ${release.rollback_mttr_ms ? `<span class="badge risk-high">${esc(r.rollbackMttr(release.rollback_mttr_ms))}</span>` : ''}
    </div>
  </section>

  <div class="split-layout">
    <section class="panel">
      <div class="panel-header">
        <h2>${esc(r.auditTitle)}</h2>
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
              <div class="audit-note">${esc(localizeAuditNote(ev, state.lang))}</div>
            </div>`,
          )
          .join('')}
      </div>
    </section>

    <section class="panel">
      <div class="panel-header">
        <div>
          <h2>${esc(r.ofrepTitle)}</h2>
          <p class="muted">${esc(r.ofrepSub)}</p>
        </div>
        <select data-select="ofrepViewCountry">
          ${ALL_COUNTRIES.map((c) => `<option value="${c}" ${state.ofrepViewCountry === c ? 'selected' : ''}>${c} ${esc(r.ofrepWebSuffix)}</option>`).join('')}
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
  document.documentElement.setAttribute('lang', state.lang === 'zh' ? 'zh-CN' : 'en');
  document.title = UI_DICT[state.lang].pageTitle;

  const app = document.getElementById('app');
  if (!app) return;

  let body = '';
  switch (state.tab) {
    case 'overview':
      body = renderOverviewTab({
        registry,
        lang: state.lang,
        country: state.sandboxCountry,
        channel: state.sandboxChannel,
        userState: state.sandboxUserState,
        campaignStage: state.sandboxCampaignStage,
        selectedPayMethod: state.sandboxPayMethod,
        activeFault: state.sandboxFault,
      });
      break;
    case 'explorer':
      body = renderExplorerTab();
      break;
    case 'guardrails':
      body = renderGuardrailsTab();
      break;
    case 'release':
      body = renderReleaseTab();
      break;
  }

  app.innerHTML = `${renderTopbar()}<div class="shell"><main>${body}</main></div>${renderPrGateModal()}`;
  bindEvents();
}

function bindEvents(): void {
  // Navigation tabs
  document.querySelectorAll<HTMLElement>('[data-tab]').forEach((el) => {
    el.addEventListener('click', () => {
      setTab(el.dataset.tab as TabId);
    });
  });

  // Tab 1 Live Checkout Sandbox events
  document.querySelectorAll<HTMLElement>('[data-sandbox-country]').forEach((el) => {
    el.addEventListener('click', () => {
      state.sandboxCountry = el.dataset.sandboxCountry as Exclude<CountryCode, 'GLOBAL'>;
      render();
    });
  });

  document.querySelectorAll<HTMLElement>('[data-sandbox-channel]').forEach((el) => {
    el.addEventListener('click', () => {
      state.sandboxChannel = el.dataset.sandboxChannel as ChannelCode;
      render();
    });
  });

  document.querySelectorAll<HTMLElement>('[data-sandbox-tier]').forEach((el) => {
    el.addEventListener('click', () => {
      state.sandboxUserState = el.dataset.sandboxTier as UserStateCode;
      render();
    });
  });

  document.querySelectorAll<HTMLInputElement>('[data-sandbox-promo]').forEach((el) => {
    el.addEventListener('change', () => {
      state.sandboxCampaignStage = el.checked ? 'flash_sale' : 'baseline';
      render();
    });
  });

  document.querySelectorAll<HTMLElement>('[data-select-pay-method]').forEach((el) => {
    el.addEventListener('click', () => {
      state.sandboxPayMethod = el.dataset.selectPayMethod!;
      render();
    });
  });

  document.querySelectorAll<HTMLElement>('[data-fault-inject]').forEach((el) => {
    el.addEventListener('click', () => {
      const fid = el.dataset.faultInject as CheckoutFaultId;
      if (state.sandboxFault === fid) {
        state.sandboxFault = null;
      } else {
        const preset = getCheckoutFaultPreset(fid);
        state.sandboxFault = fid;
        state.sandboxCountry = preset.targetCountry;
      }
      render();
    });
  });

  // Tab 2 Explorer events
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
      if (k === 'campaign_stage') state.campaign_stage = el.value as CampaignStage;
      if (k === 'domainFilter') state.domainFilter = el.value as 'all' | DomainName;
      if (k === 'scenario') {
        state.scenario = el.value as DemoScenarioId;
        if (state.scenario === 'uk_payment_narrowing' || state.scenario === 'shadow_tx') {
          state.campaign_stage = 'flash_sale';
        }
      }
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

  // Tab 3 Guardrails & Blast-Radius events
  document.querySelectorAll<HTMLElement>('[data-guardrail-preset]').forEach((el) => {
    el.addEventListener('click', () => {
      const preset = el.dataset.guardrailPreset as AppState['guardrailPreset'];
      state.guardrailPreset = preset;
      state.editorError = null;
      state.guardrailNotice = null;
      state.selectedMatrixCellIdx = null;
      if (preset === 'promoted') {
        const res = promoteSharedCore(
          registry,
          baseline.rules,
          'commerce.refund.auto_approve_window_hours',
        );
        state.guardrailRules = res.updatedRules;
      } else if (preset !== 'custom') {
        state.guardrailRules = getDemoScenario(preset).rules;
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

  document.querySelectorAll<HTMLElement>('[data-promote-key]').forEach((el) => {
    el.addEventListener('click', () => {
      const key = el.dataset.promoteKey!;
      const res = promoteSharedCore(registry, state.guardrailRules, key);
      if (res.promoted) {
        state.guardrailRules = res.updatedRules;
        state.guardrailPreset = 'custom';
        state.guardrailNotice = UI_DICT[state.lang].guardrails.promoNotice(
          key,
          res.promoted.matching_markets.join(', '),
          res.promoted.matching_rule_ids.length,
        );
        render();
      }
    });
  });

  // Tab 4 Release events
  document.querySelectorAll<HTMLElement>('[data-release-preset]').forEach((el) => {
    el.addEventListener('click', () => {
      const p = el.dataset.releasePreset as AppState['releasePreset'];
      state.releasePreset = p;
      const fresh = createInitialGovernanceEngine(p, state.lang);
      state.govEngine = fresh.govEngine;
      state.activeReleaseId = fresh.activeReleaseId;
      state.governanceNotice = null;
      render();
    });
  });

  document.querySelectorAll<HTMLElement>('[data-gov]').forEach((el) => {
    el.addEventListener('click', () => {
      const action = el.dataset.gov!;
      const rn = UI_DICT[state.lang].release.notices;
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
                ? { kind: 'error', text: rn.rejected(rec.rejection_reason ?? '') }
                : { kind: 'pass', text: rn.validatedPass(localizeReleaseState(rec.state, state.lang)) };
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
              text: rec.state === 'Scheduled' ? rn.lowRiskScheduled : rn.awaitingRegional,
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
              text: rn.twoPersonComplete,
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
              text: rn.canaryLive,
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
              text: rn.canaryPassed,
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
              text: rn.canaryBreach(rec.rollback_mttr_ms ?? 1),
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
              text: rn.manualRollback(rec.rollback_mttr_ms ?? 1),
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
              text: rn.revisedDraft,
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

  // Stop clicks inside modal dialog from closing backdrop
  document.querySelectorAll<HTMLElement>('[data-stop-propagation]').forEach((el) => {
    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
    });
  });

  // PR Gate copy buttons
  document.querySelectorAll<HTMLElement>('[data-copy-snippet]').forEach((el) => {
    el.addEventListener('click', async () => {
      const kind = el.dataset.copySnippet as 'workflow' | 'cli';
      const text = kind === 'workflow' ? DCE_GITHUB_ACTION_YAML : DCE_CLI_GATE_SNIPPET;
      await copyTextToClipboard(text);
      state.copiedBlock = kind;
      render();
      window.setTimeout(() => {
        if (state.copiedBlock === kind) {
          state.copiedBlock = null;
          render();
        }
      }, 2000);
    });
  });

  // Global actions
  document.querySelectorAll<HTMLElement>('[data-action]').forEach((el) => {
    el.addEventListener('click', () => {
      const action = el.dataset.action!;
      if (action === 'toggle-theme') {
        state.theme = state.theme === 'light' ? 'dark' : 'light';
        render();
      } else if (action === 'toggle-lang') {
        setLang(state.lang === 'en' ? 'zh' : 'en');
      } else if (action === 'open-pr-gate') {
        state.prGateOpen = true;
        state.copiedBlock = null;
        render();
      } else if (action === 'close-pr-gate') {
        state.prGateOpen = false;
        render();
      } else if (action === 'revert-safe-config') {
        state.sandboxFault = null;
        render();
      } else if (action === 'inspect-fault-guardrails') {
        if (state.sandboxFault) {
          const preset = getCheckoutFaultPreset(state.sandboxFault);
          state.guardrailPreset = 'custom';
          state.guardrailRules = preset.rules;
          state.selectedMatrixCellIdx = null;
          state.editorError = null;
          state.guardrailNotice = null;
        }
        setTab('guardrails');
      } else if (action === 'open-sandbox-in-explorer') {
        state.scenario = 'baseline';
        state.country = state.sandboxCountry;
        state.channel = state.sandboxChannel;
        state.industry = 'retail';
        state.user_state = state.sandboxUserState;
        state.campaign_stage = state.sandboxCampaignStage;
        state.domainFilter = 'all';
        state.selectedKey =
          state.sandboxCountry === 'JP'
            ? 'commerce.fraud.verification_floor'
            : 'commerce.payment.allowed_methods';
        state.contractTab = 'provenance';
        setTab('explorer');
      } else if (action === 'reset-all') {
        state.prGateOpen = false;
        state.copiedBlock = null;
        state.sandboxCountry = 'JP';
        state.sandboxChannel = 'app';
        state.sandboxUserState = 'anonymous';
        state.sandboxCampaignStage = 'baseline';
        state.sandboxPayMethod = 'card';
        state.sandboxFault = null;
        state.scenario = 'baseline';
        state.country = 'UK';
        state.channel = 'web';
        state.industry = 'retail';
        state.user_state = 'anonymous';
        state.campaign_stage = 'baseline';
        state.domainFilter = 'all';
        state.selectedKey = 'commerce.payment.allowed_methods';
        state.contractTab = 'provenance';
        state.guardrailPreset = 'silent_200';
        state.guardrailRules = getDemoScenario('silent_200').rules;
        state.selectedMatrixCellIdx = null;
        state.editorError = null;
        state.guardrailNotice = null;
        const fresh = createInitialGovernanceEngine(state.releasePreset, state.lang);
        state.govEngine = fresh.govEngine;
        state.activeReleaseId = fresh.activeReleaseId;
        state.governanceNotice = null;
        render();
      } else if (action === 'apply-live-edit') {
        try {
          const parsedVal = JSON.parse(state.editorValueText) as ConfigValue;
          state.editorError = null;
          state.guardrailNotice = null;
          state.guardrailPreset = 'custom';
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
          state.guardrailRules = [...baseline.rules, liveRule];
        } catch (err) {
          state.editorError = `${UI_DICT[state.lang].guardrails.invalidJson}: ${err instanceof Error ? err.message : String(err)}`;
        }
        render();
      }
    });
  });
}

async function copyTextToClipboard(text: string): Promise<void> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
  } catch {
    // Fallback below
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
}

window.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && state.prGateOpen) {
    state.prGateOpen = false;
    render();
  }
});

window.addEventListener('popstate', () => {
  state.tab = getTabFromUrl();
  state.lang = getLangFromUrl();
  render();
});

render();
