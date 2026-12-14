import {
  REAL_INDUSTRY_CASES,
  UI_DICT,
  getDemoScenario,
  projectToDomainConsumer,
  resolveAllForContext,
  type ChannelCode,
  type ConfigValue,
  type LayerRegistry,
  type UiLang,
} from '../../src/index.ts';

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

export interface OverviewRenderParams {
  registry: LayerRegistry;
  lang: UiLang;
  workedStep: number | 'all';
  workedChannel: ChannelCode;
}

function renderDataModelSvg(lang: UiLang): string {
  const t = UI_DICT[lang].overview.diagramParts;
  const arrow1 = lang === 'en' ? 'Resolve' : '归一化';
  const arrow2 = lang === 'en' ? 'Merge' : '归并';
  const arrow3 = lang === 'en' ? 'Project' : '剥离输出';

  return `
  <div class="svg-diagram-wrap">
    <svg class="model-svg" viewBox="0 0 1240 258" role="img" aria-label="${esc(UI_DICT[lang].overview.diagramTitle)}">
      <defs>
        <marker id="dce-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)" />
        </marker>
      </defs>

      <!-- Box 1: Scope Hierarchy -->
      <rect x="6" y="16" width="248" height="224" rx="10" fill="var(--surface-alt)" stroke="var(--info)" stroke-width="1.8" />
      <rect x="6" y="16" width="248" height="36" rx="10" fill="var(--info-bg)" />
      <text x="20" y="39" font-size="13" font-weight="700" fill="var(--info)">${esc(t.scopeTitle)}</text>
      <text x="20" y="76" font-size="11.8" font-weight="600" fill="var(--ink)">${esc(t.scopeItems[0])}</text>
      <text x="20" y="108" font-size="11.8" font-weight="600" fill="var(--ink)">${esc(t.scopeItems[1])}</text>
      <text x="20" y="140" font-size="11.8" font-weight="600" fill="var(--ink)">${esc(t.scopeItems[2])}</text>
      <text x="20" y="172" font-size="11.8" font-weight="600" fill="var(--ink)">${esc(t.scopeItems[3])}</text>
      <rect x="20" y="194" width="220" height="30" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
      <text x="30" y="213" font-size="11" font-family="var(--mono)" fill="var(--ink-muted)">sha256(RuntimeContext)</text>

      <!-- Arrow 1 -->
      <rect x="262" y="102" width="52" height="18" rx="4" fill="var(--accent-soft)" />
      <text x="288" y="114" font-size="10" text-anchor="middle" font-weight="700" fill="var(--accent)">${esc(arrow1)}</text>
      <line x1="262" y1="130" x2="310" y2="130" stroke="var(--accent)" stroke-width="2.2" marker-end="url(#dce-arrow)" />

      <!-- Box 2: 4 Isolated Layers -->
      <rect x="320" y="16" width="272" height="224" rx="10" fill="var(--surface-alt)" stroke="var(--indigo)" stroke-width="1.8" />
      <rect x="320" y="16" width="272" height="36" rx="10" fill="var(--indigo-bg)" />
      <text x="334" y="39" font-size="13" font-weight="700" fill="var(--indigo)">${esc(t.layersTitle)}</text>
      <rect x="334" y="64" width="244" height="34" rx="6" fill="var(--info-bg)" stroke="var(--info)" stroke-opacity="0.4" />
      <text x="344" y="85" font-size="11.3" font-weight="700" fill="var(--info)">${esc(t.layersItems[0])}</text>
      <rect x="334" y="106" width="244" height="34" rx="6" fill="var(--indigo-bg)" stroke="var(--indigo)" stroke-opacity="0.4" />
      <text x="344" y="127" font-size="11.3" font-weight="700" fill="var(--indigo)">${esc(t.layersItems[1])}</text>
      <rect x="334" y="148" width="244" height="34" rx="6" fill="var(--warn-bg)" stroke="var(--warn)" stroke-opacity="0.4" />
      <text x="344" y="169" font-size="11.3" font-weight="700" fill="var(--warn)">${esc(t.layersItems[2])}</text>
      <rect x="334" y="190" width="244" height="34" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-opacity="0.4" />
      <text x="344" y="211" font-size="11.3" font-weight="700" fill="var(--accent)">${esc(t.layersItems[3])}</text>

      <!-- Arrow 2 -->
      <rect x="600" y="102" width="52" height="18" rx="4" fill="var(--accent-soft)" />
      <text x="626" y="114" font-size="10" text-anchor="middle" font-weight="700" fill="var(--accent)">${esc(arrow2)}</text>
      <line x1="600" y1="130" x2="648" y2="130" stroke="var(--accent)" stroke-width="2.2" marker-end="url(#dce-arrow)" />

      <!-- Box 3: 4 Merge Strategies -->
      <rect x="658" y="16" width="262" height="224" rx="10" fill="var(--surface-alt)" stroke="var(--warn)" stroke-width="1.8" />
      <rect x="658" y="16" width="262" height="36" rx="10" fill="var(--warn-bg)" />
      <text x="672" y="39" font-size="13" font-weight="700" fill="var(--warn)">${esc(t.mergeTitle)}</text>
      <rect x="672" y="64" width="234" height="34" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
      <text x="682" y="85" font-size="11.3" font-weight="600" fill="var(--ink)">${esc(t.mergeItems[0])}</text>
      <rect x="672" y="106" width="234" height="34" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
      <text x="682" y="127" font-size="11.3" font-weight="600" fill="var(--info)">${esc(t.mergeItems[1])}</text>
      <rect x="672" y="148" width="234" height="34" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
      <text x="682" y="169" font-size="11.3" font-weight="600" fill="var(--indigo)">${esc(t.mergeItems[2])}</text>
      <rect x="672" y="190" width="234" height="34" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
      <text x="682" y="211" font-size="11.3" font-weight="600" fill="var(--fail)">${esc(t.mergeItems[3])}</text>

      <!-- Arrow 3 -->
      <rect x="928" y="102" width="52" height="18" rx="4" fill="var(--accent-soft)" />
      <text x="954" y="114" font-size="10" text-anchor="middle" font-weight="700" fill="var(--accent)">${esc(arrow3)}</text>
      <line x1="928" y1="130" x2="976" y2="130" stroke="var(--accent)" stroke-width="2.2" marker-end="url(#dce-arrow)" />

      <!-- Box 4: Consumer Outputs -->
      <rect x="986" y="16" width="248" height="224" rx="10" fill="var(--surface-alt)" stroke="var(--pass)" stroke-width="1.8" />
      <rect x="986" y="16" width="248" height="36" rx="10" fill="var(--pass-bg)" />
      <text x="1000" y="39" font-size="13" font-weight="700" fill="var(--pass)">${esc(t.outputTitle)}</text>
      <text x="1000" y="78" font-size="11.5" font-weight="600" fill="var(--ink)">• ${esc(t.outputItems[0])}</text>
      <text x="1000" y="114" font-size="11.5" font-weight="600" fill="var(--ink)">• ${esc(t.outputItems[1])}</text>
      <text x="1000" y="150" font-size="11.5" font-weight="600" fill="var(--ink)">• ${esc(t.outputItems[2])}</text>
      <text x="1000" y="186" font-size="11.5" font-weight="600" fill="var(--ink)">• ${esc(t.outputItems[3])}</text>
      <rect x="1000" y="202" width="220" height="24" rx="5" fill="var(--pass-bg)" />
      <text x="1012" y="218" font-size="10.8" font-family="var(--mono)" font-weight="700" fill="var(--pass)">Zero rule/market.id leak</text>
    </svg>
  </div>`;
}

export function renderOverviewTab(params: OverviewRenderParams): string {
  const { registry, lang, workedStep, workedChannel } = params;
  const ov = UI_DICT[lang].overview;
  const baseline = getDemoScenario('baseline');

  // Live worked example resolution using real engine
  const ukSnap = resolveAllForContext(registry, baseline.rules, {
    country: 'UK',
    channel: workedChannel,
    industry: 'retail',
    user_state: 'anonymous',
    campaign_stage: 'baseline',
  });
  const paymentCell = ukSnap.by_key['commerce.payment.allowed_methods']!;
  const commerceDto = projectToDomainConsumer(ukSnap, 'commerce');
  const trace = paymentCell.sourceProvenance.merge_trace;

  const stepValues: ConfigValue[] = [
    trace[1]?.resulting_value ?? trace[0]?.resulting_value ?? paymentCell.value,
    trace[2]?.resulting_value ?? paymentCell.value,
    trace[3]?.resulting_value ?? paymentCell.value,
    commerceDto.values['commerce.payment.allowed_methods'] ?? paymentCell.value,
  ];

  const dtoSnippet = {
    domain: commerceDto.domain,
    context_hash: commerceDto.context_hash.slice(0, 16) + '...',
    country: commerceDto.runtime_context.country,
    channel: commerceDto.runtime_context.channel,
    values: {
      'commerce.checkout.currency': commerceDto.values['commerce.checkout.currency'],
      'commerce.tax.display_mode': commerceDto.values['commerce.tax.display_mode'],
      'commerce.payment.allowed_methods':
        commerceDto.values['commerce.payment.allowed_methods'],
    },
  };

  return `
  <section class="panel hero-panel" id="overview-hero">
    <div class="hero-copy">
      <span class="hero-eyebrow">${esc(ov.heroEyebrow)}</span>
      <h2>${esc(ov.heroTitle)}</h2>
      <p class="hero-lead">${esc(ov.heroLead)}</p>
      <div class="hero-jumps">
        <a class="pill-btn active" href="#data-model-section">${esc(ov.jumpDiagram)}</a>
        <a class="pill-btn" href="#worked-example-section">${esc(ov.jumpWorked)}</a>
        <a class="pill-btn" href="#industry-cases-section">${esc(ov.jumpCases)}</a>
      </div>
    </div>
  </section>

  <section class="panel" id="data-model-section">
    <div class="panel-header">
      <div>
        <h2>${esc(ov.diagramTitle)}</h2>
        <p class="muted">${esc(ov.diagramSubtitle)}</p>
      </div>
    </div>
    ${renderDataModelSvg(lang)}

    <div class="table-wrap spaced-top">
      <div class="subhead-label">${esc(ov.mergeMatrixTitle)}</div>
      <table class="config-table">
        <thead>
          <tr>
            <th>${lang === 'en' ? 'Merge Strategy' : '合并策略'}</th>
            <th>${lang === 'en' ? 'Algebraic Rule' : '归并规则'}</th>
            <th>${lang === 'en' ? 'Real Bugs Prevented (Cases 1–3)' : '拦截的真实生产缺陷（案例 1–3）'}</th>
          </tr>
        </thead>
        <tbody>
          ${ov.mergeRows
            .map(
              (row) => `
            <tr>
              <td><span class="badge strategy-${esc(row.strategy)}">${esc(row.strategy)}</span></td>
              <td class="mono">${esc(row.rule)}</td>
              <td>${esc(row.solves)}</td>
            </tr>`,
            )
            .join('')}
        </tbody>
      </table>
    </div>
  </section>

  <section class="panel" id="worked-example-section">
    <div class="panel-header">
      <div>
        <span class="badge layer-business_policy">${esc(ov.workedTitle)}</span>
        <h2 class="worked-question">${esc(ov.workedQuestion)}</h2>
        <p class="muted">${esc(ov.workedSubtitle)}</p>
      </div>
      <div class="worked-controls">
        <span class="muted">${esc(ov.workedChannelLabel)}:</span>
        <button class="pill-btn ${workedChannel === 'web' ? 'active' : ''}" data-worked-channel="web">WEB</button>
        <button class="pill-btn ${workedChannel === 'app' ? 'active' : ''}" data-worked-channel="app">APP</button>
        <button class="pill-btn ${workedStep === 'all' ? 'active' : ''}" data-worked-step="all">${esc(ov.workedShowAll)}</button>
        <button class="btn btn-primary" data-action="jump-uk-worked">${esc(ov.workedOpenInResolver)}</button>
      </div>
    </div>

    <div class="worked-grid">
      ${ov.workedSteps
        .map((st, idx) => {
          const active = workedStep === 'all' || workedStep === idx;
          const val = stepValues[idx]!;
          return `
          <button class="worked-step-card ${active ? 'active' : 'dimmed'}" data-worked-step="${idx}">
            <div class="worked-step-head">
              <span class="step-num">${idx + 1}</span>
              <span class="worked-step-title">${esc(st.stepTitle)}</span>
            </div>
            <div class="mono worked-scope-tag">${esc(st.scopeTag)}</div>
            <div class="mono worked-val">${esc(formatVal(val))}</div>
            <p class="worked-exp">${esc(st.explanation)}</p>
          </button>`;
        })
        .join('')}
    </div>

    <div class="worked-dto-strip">
      <div>
        <div class="subhead-label">${esc(ov.workedDtoLabel)}</div>
        <p class="muted">${esc(ov.workedNoIfElse)}</p>
      </div>
      <pre class="worked-dto-pre">${esc(JSON.stringify(dtoSnippet, null, 2))}</pre>
    </div>
  </section>

  <section class="panel" id="industry-cases-section">
    <div class="panel-header">
      <div>
        <h2>${esc(ov.casesTitle)}</h2>
        <p class="muted">${esc(ov.casesSubtitle)}</p>
      </div>
    </div>

    <div class="cases-grid">
      ${REAL_INDUSTRY_CASES.map((c) => {
        const badge = lang === 'zh' ? c.badge_zh : c.badge_en;
        const title = lang === 'zh' ? c.title_zh : c.title_en;
        const summary = lang === 'zh' ? c.summary_zh : c.summary_en;
        const pitfall = lang === 'zh' ? c.pitfall_zh : c.pitfall_en;
        const fix = lang === 'zh' ? c.engine_fix_zh : c.engine_fix_en;
        return `
        <article class="case-card">
          <div class="case-head">
            <span class="badge layer-capability">${esc(badge)}</span>
            <h3>${esc(title)}</h3>
          </div>
          <p class="case-summary">${esc(summary)}</p>
          <div class="case-box case-pitfall">
            <strong>${esc(ov.pitfallLabel)}:</strong> ${esc(pitfall)}
          </div>
          <div class="case-box case-fix">
            <strong>${esc(ov.engineFixLabel)}:</strong> ${esc(fix)}
          </div>
          <div class="case-sources">
            <span class="case-sources-label">${esc(ov.sourcesLabel)}:</span>
            <div class="case-links">
              ${c.citations
                .map(
                  (cit) =>
                    `<a href="${esc(cit.url)}" target="_blank" rel="noopener">${esc(lang === 'zh' ? cit.label_zh : cit.label_en)}</a>`,
                )
                .join('')}
            </div>
          </div>
          <div class="case-footer">
            <button class="btn btn-primary" data-load-case="${esc(c.id)}">${esc(ov.loadCaseBtn)} &rarr;</button>
          </div>
        </article>`;
      }).join('')}
    </div>

    <div class="table-wrap spaced-top">
      <div class="panel-header">
        <div>
          <h3>${esc(ov.marketMatrixTitle)}</h3>
          <p class="muted">${esc(ov.marketMatrixSubtitle)}</p>
        </div>
      </div>
      <table class="config-table">
        <thead>
          <tr>
            ${ov.marketMatrixHeaders.map((h) => `<th>${esc(h)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${ov.marketRows
            .map(
              (row) => `
            <tr>
              <td class="mono"><strong>${esc(row.market)}</strong></td>
              <td>${esc(row.currencyMinor)}</td>
              <td>${esc(row.paymentAsync)}</td>
              <td>${esc(row.taxDisplay)}</td>
              <td>${esc(row.statutoryFloor)}</td>
              <td><button class="pill-btn" data-load-market="${esc(row.countryCode)}">${esc(ov.marketQuickLoad)} ${esc(row.countryCode)}</button></td>
            </tr>`,
            )
            .join('')}
        </tbody>
      </table>
    </div>
  </section>`;
}
