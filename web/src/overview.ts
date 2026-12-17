import {
  UI_DICT,
  computeBlastRadiusDiff,
  evaluateDomainPipeline,
  getCrossDomainFaultPreset,
  getDemoScenario,
  getWorkbenchScenarioConfig,
  lintConfiguration,
  localizeDiagnostic,
  resolveAllForContext,
  type ConfigRule,
  type ConfigValue,
  type CountryCode,
  type ChannelCode,
  type CrossDomainFaultId,
  type LayerRegistry,
  type UiLang,
  type WorkbenchScenarioId,
} from '../../src/index.ts';

function esc(value: unknown): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtUsdCents(cents: number): string {
  const neg = cents < 0;
  const abs = Math.abs(cents);
  return `${neg ? '-' : ''}$${(abs / 100).toFixed(2)}`;
}

export interface OverviewRenderParams {
  registry: LayerRegistry;
  lang: UiLang;
  country: Exclude<CountryCode, 'GLOBAL'>;
  channel: ChannelCode;
  workbenchScenario: WorkbenchScenarioId;
  orderGrossUsd: 100 | 250 | 500;
  activeFault: CrossDomainFaultId | null;
}

const COUNTRY_META: Record<
  Exclude<CountryCode, 'GLOBAL'>,
  { flag: string; nameEn: string; nameZh: string }
> = {
  US: { flag: '🇺🇸', nameEn: 'US', nameZh: 'US 美国' },
  UK: { flag: '🇬🇧', nameEn: 'UK', nameZh: 'UK 英国' },
  JP: { flag: '🇯🇵', nameEn: 'JP', nameZh: 'JP 日本' },
  SG: { flag: '🇸🇬', nameEn: 'SG', nameZh: 'SG 新加坡' },
  ID: { flag: '🇮🇩', nameEn: 'ID', nameZh: 'ID 印尼' },
};

const PAYMENT_LABELS: Record<string, { en: string; zh: string }> = {
  card: { en: 'Card', zh: '银行卡' },
  apple_pay: { en: 'Apple Pay', zh: 'Apple Pay' },
  google_pay: { en: 'Google Pay', zh: 'Google Pay' },
  paypal: { en: 'PayPal', zh: 'PayPal' },
  konbini: { en: 'Konbini', zh: '便利店 Konbini' },
  paynow: { en: 'PayNow', zh: 'PayNow' },
  cod: { en: 'COD', zh: '货到付款 COD' },
  sepa: { en: 'SEPA', zh: 'SEPA' },
};

function formatTraceStepValue(key: string, val: ConfigValue, lang: UiLang): string {
  switch (key) {
    case 'trade.checkout.currency':
      return `${lang === 'zh' ? '报价币种' : 'Currency'} → ${String(val)}`;
    case 'trade.tax.display_mode':
      return `${lang === 'zh' ? '税费口径' : 'Tax Mode'} → ${String(val)}`;
    case 'trade.fulfillment.state_machine':
      return `${lang === 'zh' ? '履约状态机' : 'Fulfillment'} → ${String(val)}`;
    case 'trade.refund.auto_approve_window_hours':
      return `${lang === 'zh' ? '退款窗口' : 'Refund Window'} → ${String(val)}h`;
    case 'marketing.promo.discount_pct':
      return `${lang === 'zh' ? '大促折扣' : 'Discount'} → ${String(val)}%`;
    case 'marketing.promo.funding_split':
      return `${lang === 'zh' ? '补贴分摊' : 'Subsidy Split'} → ${String(val)}`;
    case 'funds.payment.allowed_methods': {
      const list = Array.isArray(val) ? val.map((m) => PAYMENT_LABELS[m]?.[lang] ?? m) : [];
      return `${lang === 'zh' ? '支付轨道' : 'Rails'} → ${list.join(', ')}`;
    }
    case 'funds.fraud.verification_floor':
      return `${lang === 'zh' ? '3DS/KYC 底线' : '3DS Floor'} → Level ${String(val)}`;
    case 'funds.settlement.hold_days':
      return `${lang === 'zh' ? '资金账期' : 'Settlement Hold'} → T+${String(val)}`;
    case 'commission.base_formula':
      return `${lang === 'zh' ? '分佣基数' : 'Comm Base'} → ${String(val)}`;
    case 'commission.affiliate.rate_bps':
      return `${lang === 'zh' ? '达人佣金率' : 'Affiliate Rate'} → ${(Number(val) / 100).toFixed(1)}%`;
    case 'commission.payout_hold_days':
      return `${lang === 'zh' ? '打款账期' : 'Payout Hold'} → T+${String(val)}`;
    case 'orchestration.order.stages':
      return Array.isArray(val) && val.includes('biometric_gate')
        ? lang === 'zh'
          ? '编排顺序 → +Face ID 生物验证'
          : 'Stages → +biometric_gate'
        : `${lang === 'zh' ? '编排阶段' : 'Stages'} → ${(val as string[]).length} steps`;
    default:
      return `${key} → ${Array.isArray(val) ? val.join(', ') : String(val)}`;
  }
}

export function renderOverviewTab(params: OverviewRenderParams): string {
  const {
    registry,
    lang,
    country,
    channel,
    workbenchScenario,
    orderGrossUsd,
    activeFault,
  } = params;

  const ov = UI_DICT[lang].overview;
  const baseline = getDemoScenario('baseline');
  const scenarioCfg = getWorkbenchScenarioConfig(workbenchScenario);
  const faultPreset = activeFault
    ? getCrossDomainFaultPreset(activeFault, scenarioCfg.rules)
    : null;
  const activeRules: ConfigRule[] = faultPreset ? faultPreset.rules : scenarioCfg.rules;

  const runtimeCtxInput = {
    country,
    channel,
    industry: 'retail' as const,
    user_state: 'anonymous' as const,
    campaign_stage: scenarioCfg.campaignStage,
  };

  const pipeline = evaluateDomainPipeline(
    registry,
    activeRules,
    runtimeCtxInput,
    orderGrossUsd,
  );
  const snap = resolveAllForContext(registry, activeRules, runtimeCtxInput);

  // Compute CI PR Gate diagnostics & blast radius when fault is active
  const faultLint = faultPreset
    ? lintConfiguration(registry, faultPreset.rules, { orderGrossUsd })
    : null;
  const faultDiff = faultPreset
    ? computeBlastRadiusDiff(registry, baseline.rules, faultPreset.rules)
    : null;

  const { trade, marketing, funds, commission } = pipeline;
  const hasAnyViolation = !pipeline.healthy || Boolean(faultLint && !faultLint.passed);
  const faultedDomains = new Set<string>(faultPreset?.affectedDomains ?? []);
  for (const iss of pipeline.issues) {
    for (const d of iss.domains) faultedDomains.add(d);
  }
  if (faultLint) {
    for (const diag of faultLint.diagnostics) {
      if (diag.severity === 'error') faultedDomains.add(diag.domain);
    }
  }

  // Unit economics margin status
  const payoutBeforeSettlement = pipeline.issues.some(
    (i) => i.code === 'DCE_PAYOUT_BEFORE_SETTLEMENT',
  );
  const marginAtRisk =
    commission.platform_net_margin_pct < 5 ||
    payoutBeforeSettlement ||
    !pipeline.healthy ||
    Boolean(faultLint && !faultLint.passed);
  const clampedMarginBarPct = Math.max(4, Math.min(100, Math.round(commission.platform_net_margin_pct)));

  // Build 4-layer "Why did this win?" waterfall trace from real engine merge_trace
  const traceKeys = [
    'trade.checkout.currency',
    'trade.tax.display_mode',
    'trade.fulfillment.state_machine',
    'trade.refund.auto_approve_window_hours',
    'marketing.promo.discount_pct',
    'marketing.promo.funding_split',
    'funds.payment.allowed_methods',
    'funds.fraud.verification_floor',
    'funds.settlement.hold_days',
    'commission.base_formula',
    'commission.affiliate.rate_bps',
    'commission.payout_hold_days',
    'orchestration.order.stages',
  ];

  const layerItems: [string[], string[], string[], string[]] = [[], [], [], []];
  for (const key of traceKeys) {
    const cell = snap.by_key[key];
    if (!cell) continue;
    for (const step of cell.sourceProvenance.merge_trace) {
      if (step.action === 'unchanged') continue;
      const hasFacet = step.scope_label.includes('[user=') || step.scope_label.includes('[stage=');
      if (hasFacet) {
        layerItems[3].push(formatTraceStepValue(key, step.resulting_value, lang));
      } else if (step.scope_level === 'default' || step.scope_level === 'global') {
        if (
          key === 'trade.checkout.currency' ||
          key === 'funds.fraud.verification_floor' ||
          key === 'funds.payment.allowed_methods' ||
          key === 'commission.base_formula' ||
          key === 'commission.payout_hold_days'
        ) {
          if (step.scope_level === 'default' && key === 'trade.checkout.currency') {
            layerItems[0].push(formatTraceStepValue(key, step.resulting_value, lang));
          } else if (step.scope_level === 'global') {
            layerItems[0].push(formatTraceStepValue(key, step.resulting_value, lang));
          } else if (step.scope_level === 'default' && (key === 'commission.base_formula' || key === 'commission.payout_hold_days')) {
            layerItems[0].push(formatTraceStepValue(key, step.resulting_value, lang));
          }
        }
      } else if (step.scope_level === 'region' || step.scope_level === 'country') {
        layerItems[1].push(formatTraceStepValue(key, step.resulting_value, lang));
      } else if (step.scope_level === 'channel') {
        layerItems[2].push(formatTraceStepValue(key, step.resulting_value, lang));
      }
    }
  }

  const dedupCol = (items: string[]): string[] => Array.from(new Set(items)).slice(0, 5);
  const waterfallCols = [
    {
      title: ov.traceLayerLabels[0],
      scope: 'global',
      items: dedupCol(layerItems[0]),
    },
    {
      title: ov.traceLayerLabels[1],
      scope: `${snap.runtime_context.region.toUpperCase()} → ${country}`,
      items: dedupCol(layerItems[1]),
    },
    {
      title: ov.traceLayerLabels[2],
      scope: channel === 'app' ? 'ios_app' : 'web',
      items: dedupCol(layerItems[2]),
    },
    {
      title: ov.traceLayerLabels[3],
      scope: ov.scenarioLabels[workbenchScenario],
      items: dedupCol(layerItems[3]),
    },
  ];

  const sdkSnippet = `const out = evaluateDomainPipeline(registry, rules, { country: '${country}', channel: '${channel}', campaign_stage: '${scenarioCfg.campaignStage}' }, ${orderGrossUsd});`;

  // Render inline CI PR Gate Alert if a fault is active
  let prAlertHtml = '';
  if (faultPreset && faultLint && faultDiff) {
    const errors = faultLint.diagnostics.filter((d) => d.severity === 'error');
    const primaryErr = errors[0];
    const locErr = primaryErr ? localizeDiagnostic(primaryErr, lang) : null;
    const pct = Math.round((faultDiff.changed_cells / faultDiff.total_cells) * 100);
    const marketsStr = faultDiff.affected_markets.join(', ') || (faultPreset.targetCountry ?? 'GLOBAL');

    prAlertHtml = `
      <div class="pr-gate-alert" role="alert" id="sandbox-pr-alert">
        <div class="pr-gate-alert-head">
          <span class="pr-gate-badge">⛔ ${esc(ov.prAlertBlocked)}</span>
          <div class="pr-gate-codes">
            ${Array.from(new Set(errors.map((e) => e.code)))
              .map((code) => `<code class="pr-err-code">${esc(code)}</code>`)
              .join('')}
          </div>
        </div>
        <div class="pr-gate-alert-body">
          <div class="pr-gate-row">
            <strong>${esc(ov.prAlertInvariantLabel)}:</strong>
            <span>${esc(locErr?.message ?? primaryErr?.message ?? 'Cross-domain coupling guardrail violation')}</span>
          </div>
          <div class="pr-gate-row">
            <strong>${esc(ov.prAlertBlastLabel)}:</strong>
            <span>${esc(ov.prAlertTrafficText(faultDiff.changed_cells, faultDiff.total_cells, pct, marketsStr))}</span>
          </div>
        </div>
        <div class="pr-gate-alert-actions">
          <button class="btn btn-danger" data-action="revert-safe-config">${esc(ov.prAlertRevertBtn)}</button>
          <button class="btn btn-ghost" data-action="inspect-fault-guardrails">${esc(ov.prAlertInspectBtn)}</button>
        </div>
      </div>`;
  }

  const countriesList: Array<Exclude<CountryCode, 'GLOBAL'>> = ['US', 'UK', 'JP', 'SG', 'ID'];
  const scenarioList: WorkbenchScenarioId[] = [
    'standard_order',
    'holiday_promo_affiliate',
    'cod_high_risk',
  ];
  const grossList: Array<100 | 250 | 500> = [100, 250, 500];
  const faultIds: CrossDomainFaultId[] = [
    'marketing_writes_funds',
    'double_bleed',
    'payout_before_settlement',
    'clawback_and_3ds_bypass',
  ];

  const domainCardsData = [
    {
      id: 'trade' as const,
      meta: ov.domainCards.trade,
      isFault: faultedDomains.has('trade'),
      metrics: [
        [lang === 'zh' ? '报价 / 币种' : 'Quote / Currency', `${fmtUsdCents(trade.gross_list_cents)} (${trade.currency})`],
        [
          lang === 'zh' ? '税费口径' : 'Tax Basis',
          `${trade.tax_mode} · ${(trade.tax_rate_bps / 100).toFixed(2)}% (${fmtUsdCents(trade.tax_cents)})`,
        ],
        [lang === 'zh' ? '履约状态机' : 'Fulfillment SM', trade.fulfillment_state_machine],
        [
          lang === 'zh' ? '退款窗 / COD上限' : 'Refund / COD Cap',
          `${trade.refund_auto_approve_window_hours}h · $${trade.cod_max_order_usd}`,
        ],
      ],
    },
    {
      id: 'marketing' as const,
      meta: ov.domainCards.marketing,
      isFault: faultedDomains.has('marketing'),
      metrics: [
        [
          lang === 'zh' ? '折扣 / 客户实付' : 'Discount / Payable',
          `${marketing.discount_pct}% (-${fmtUsdCents(marketing.customer_discount_cents)}) → ${fmtUsdCents(marketing.customer_payable_cents)}`,
        ],
        [lang === 'zh' ? '补贴分摊' : 'Subsidy Split', marketing.funding_split],
        [
          lang === 'zh' ? '平台 / 商家出资' : 'Plat / Merch Cost',
          `${fmtUsdCents(marketing.platform_subsidy_cents)} / ${fmtUsdCents(marketing.merchant_subsidy_cents)}`,
        ],
        [lang === 'zh' ? '活动横幅' : 'Campaign Variant', marketing.campaign_variant],
      ],
    },
    {
      id: 'funds' as const,
      meta: ov.domainCards.funds,
      isFault: faultedDomains.has('funds'),
      metrics: [
        [
          lang === 'zh' ? '可用支付通道' : 'Payment Rails',
          funds.allowed_methods.map((m) => PAYMENT_LABELS[m]?.[lang] ?? m).join(', '),
        ],
        [
          lang === 'zh' ? '3DS/KYC 底线' : '3DS/KYC Floor',
          `Level ${funds.verification_floor}${funds.verification_locked ? (lang === 'zh' ? ' (底线已锁定)' : ' (Locked)') : ''}`,
        ],
        [
          lang === 'zh' ? '通道费 / 账期' : 'PSP Fee / Hold',
          `${(funds.payment_fee_bps / 100).toFixed(2)}% (${fmtUsdCents(funds.processing_fee_cents)}) · T+${funds.settlement_hold_days}`,
        ],
        [lang === 'zh' ? '净入账现金' : 'Net Settled Cash', fmtUsdCents(funds.net_settled_cash_cents)],
      ],
    },
    {
      id: 'commission' as const,
      meta: ov.domainCards.commission,
      isFault: faultedDomains.has('commission'),
      metrics: [
        [lang === 'zh' ? '分佣基数公式' : 'Base Formula', `${commission.base_formula} (${fmtUsdCents(commission.commission_basis_cents)})`],
        [
          lang === 'zh' ? '达人佣金' : 'Creator Payout',
          `${(commission.affiliate_rate_bps / 100).toFixed(1)}% = ${fmtUsdCents(commission.creator_commission_cents)}`,
        ],
        [
          lang === 'zh' ? '打款账期 / 触发' : 'Hold / Trigger',
          `T+${commission.payout_hold_days} · ${commission.payout_trigger}`,
        ],
        [
          lang === 'zh' ? '退款追回' : 'Refund Clawback',
          commission.clawback_on_refund ? (lang === 'zh' ? 'ON (已开启)' : 'ON (Protected)') : (lang === 'zh' ? 'OFF (裸奔风险)' : 'OFF (Exposed)'),
        ],
      ],
    },
  ];

  return `
  <section class="hook-strip" id="overview-hero">
    <span class="hook-badge">${esc(ov.hookBadge)}</span>
    <h2 class="hook-line">${esc(ov.hookLine)}</h2>
    <div class="hook-meta">${esc(ov.hookMeta)}</div>
  </section>

  <div class="workbench-grid workbench-4domain-grid">
    <!-- Left Column: Controls + 4 Cross-Domain Fault Triggers -->
    <div class="workbench-left">
      <section class="panel sandbox-controls-panel">
        <div class="panel-header">
          <div>
            <h2>${esc(ov.controlsTitle)}</h2>
            <p class="muted">${esc(ov.controlsSubtitle)}</p>
          </div>
        </div>

        <div class="sandbox-control-block">
          <div class="control-label-row">${esc(ov.countryLabel)}</div>
          <div class="country-pills" role="group" aria-label="${esc(ov.countryLabel)}">
            ${countriesList
              .map((c) => {
                const meta = COUNTRY_META[c];
                return `<button class="country-pill ${country === c ? 'active' : ''}" data-sandbox-country="${c}">${meta.flag} ${esc(lang === 'zh' ? meta.nameZh : meta.nameEn)}</button>`;
              })
              .join('')}
          </div>
        </div>

        <div class="sandbox-dual-row">
          <div class="sandbox-control-block">
            <div class="control-label-row">${esc(ov.channelLabel)}</div>
            <div class="pill-group">
              <button class="pill-btn ${channel === 'web' ? 'active' : ''}" data-sandbox-channel="web">🌐 ${esc(ov.channelWeb)}</button>
              <button class="pill-btn ${channel === 'app' ? 'active' : ''}" data-sandbox-channel="app">📱 ${esc(ov.channelApp)}</button>
            </div>
          </div>

          <div class="sandbox-control-block">
            <div class="control-label-row">${esc(ov.orderGrossLabel)}</div>
            <div class="pill-group">
              ${grossList
                .map(
                  (amt) =>
                    `<button class="pill-btn ${orderGrossUsd === amt ? 'active' : ''}" data-sandbox-gross="${amt}">$${amt}</button>`,
                )
                .join('')}
            </div>
          </div>
        </div>

        <div class="sandbox-control-block">
          <div class="control-label-row">${esc(ov.scenarioLabel)}</div>
          <div class="pill-group">
            ${scenarioList
              .map(
                (sid) =>
                  `<button class="pill-btn ${workbenchScenario === sid ? 'active' : ''}" data-sandbox-scenario="${sid}">${esc(ov.scenarioLabels[sid])}</button>`,
              )
              .join('')}
          </div>
        </div>
      </section>

      <section class="panel fault-panel">
        <div class="panel-header">
          <div>
            <h2>${esc(ov.faultTitle)}</h2>
            <p class="muted">${esc(ov.faultSubtitle)}</p>
          </div>
        </div>

        <div class="fault-buttons">
          ${faultIds
            .map((fid) => {
              const fb = ov.faultButtons[fid];
              const isActive = activeFault === fid;
              return `
              <button class="fault-btn ${isActive ? 'active' : ''}" data-fault-inject="${fid}">
                <div class="fault-btn-top">
                  <span class="fault-btn-label">💥 ${esc(fb.label)}</span>
                  <span class="fault-btn-tag">${esc(fb.tag)}</span>
                </div>
                <span class="fault-btn-hint mono">${esc(fb.ruleHint)}</span>
              </button>`;
            })
            .join('')}
        </div>

        ${prAlertHtml}
      </section>
    </div>

    <!-- Right/Main Column: 4-Domain Immutable Pipeline Strip + Live Unit Economics Bar -->
    <div class="workbench-right">
      <section class="panel pipeline-panel ${hasAnyViolation ? 'pipeline-has-fault' : ''}">
        <div class="checkout-preview-top">
          <div>
            <h2>${esc(ov.pipelineTitle)}</h2>
            <p class="muted">${esc(ov.pipelineSubtitle)}</p>
          </div>
          <span class="pipeline-status-pill ${hasAnyViolation ? 'status-bad' : 'status-ok'}">
            ${hasAnyViolation ? `⛔ ${esc(ov.pipelineBlockedBadge)}` : `✓ ${esc(ov.pipelineHealthyBadge)}`}
          </span>
        </div>

        ${
          faultPreset
            ? `<div class="checkout-guard-banner">🛡️ ${esc(ov.pipelineBlockedWarn)}</div>`
            : ''
        }

        <div class="pipeline-4col" id="pipeline-4col">
          ${domainCardsData
            .map(
              (card, idx) => `
              <div class="domain-pipe-card domain-card-${card.id} ${card.isFault ? 'domain-card-fault' : ''}">
                <div class="domain-pipe-head">
                  <span class="domain-pipe-title">${esc(card.meta.title)}</span>
                  <span class="domain-pipe-badge mono">${card.id.toUpperCase()}</span>
                </div>
                <dl class="domain-facts-list">
                  ${card.metrics
                    .map(
                      ([k, v]) => `
                      <div class="domain-fact-row">
                        <dt>${esc(k)}</dt>
                        <dd class="mono">${esc(v)}</dd>
                      </div>`,
                    )
                    .join('')}
                </dl>
                <div class="domain-boundary-box">
                  <div><strong class="bnd-owns">${esc(ov.ownsLabel)}:</strong> ${esc(card.meta.owns)}</div>
                  <div><strong class="bnd-reads">${esc(ov.readsLabel)}:</strong> ${esc(card.meta.reads)}</div>
                  <div><strong class="bnd-forbid">${esc(ov.forbiddenLabel)}:</strong> ${esc(card.meta.forbidden)}</div>
                </div>
                ${idx < 3 ? '<span class="pipe-arrow" aria-hidden="true">→</span>' : ''}
              </div>`,
            )
            .join('')}
        </div>

        <!-- Live Platform Unit Economics / Net Margin Bar -->
        <div class="unit-econ-box ${marginAtRisk ? 'unit-econ-red' : 'unit-econ-green'}" id="unit-economics-bar">
          <div class="unit-econ-head">
            <span class="unit-econ-title">${esc(ov.unitEconTitle)}</span>
            <span class="unit-econ-pill mono">
              ${marginAtRisk ? `⚠ ${esc(ov.unitEconCritical)}` : `✓ ${esc(ov.unitEconHealthy)}`}
            </span>
          </div>
          <div class="unit-econ-equation mono">
            <span>${esc(ov.unitEconNetCash)} <strong>${fmtUsdCents(funds.net_settled_cash_cents)}</strong></span>
            <span>− ${esc(ov.unitEconTax)} <strong>${fmtUsdCents(funds.tax_remittance_cents)}</strong></span>
            <span>− ${esc(ov.unitEconFee)} <strong>${fmtUsdCents(funds.processing_fee_cents)}</strong></span>
            <span>− ${esc(ov.unitEconPlatformSub)} <strong>${fmtUsdCents(marketing.platform_subsidy_cents)}</strong></span>
            <span>− ${esc(ov.unitEconCreatorComm)} <strong>${fmtUsdCents(commission.creator_commission_cents)}</strong></span>
            <span class="unit-econ-eq-result">= ${esc(ov.unitEconMargin)} <strong>${fmtUsdCents(commission.platform_net_margin_cents)} (${commission.platform_net_margin_pct.toFixed(2)}%)</strong></span>
          </div>
          <div class="margin-bar-track" aria-label="Platform net margin percentage">
            <div class="margin-bar-fill" style="width: ${clampedMarginBarPct}%"></div>
          </div>
        </div>
      </section>
    </div>
  </div>

  <!-- Bottom Section: Domain Ownership Matrix + 4-Layer Config Waterfall + 1-Line SDK -->
  <section class="panel trace-panel" id="why-did-this-win">
    <div class="panel-header">
      <div>
        <h2>${esc(ov.ownershipTitle)}</h2>
        <p class="muted">${esc(ov.ownershipSubtitle)}</p>
      </div>
      <button class="btn btn-indigo-outline" data-action="open-sandbox-in-explorer">${esc(ov.traceInspectMatrixBtn)}</button>
    </div>

    <div class="table-wrap ownership-matrix-wrap">
      <table class="config-table ownership-table">
        <thead>
          <tr>
            ${ov.ownershipCols.map((c) => `<th>${esc(c)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${ov.ownershipRows
            .map(
              (row) => `
              <tr>
                <td><span class="badge domain-${row.domainKey}">${esc(row.badge)}</span></td>
                <td>${esc(row.owns)}</td>
                <td class="mono">${esc(row.reads)}</td>
                <td class="muted">${esc(row.forbidden)}</td>
              </tr>`,
            )
            .join('')}
        </tbody>
      </table>
    </div>

    <div class="sdk-call-bar">
      <span class="sdk-badge">${esc(ov.traceSdkLabel)}</span>
      <code class="sdk-code mono">${esc(sdkSnippet)}</code>
    </div>

    <div class="waterfall-4col">
      ${waterfallCols
        .map(
          (col, idx) => `
          <div class="wf-col">
            <div class="wf-col-head">
              <span class="wf-col-title">${esc(col.title)}</span>
              <span class="wf-col-scope mono">${esc(col.scope)}</span>
            </div>
            <ul class="wf-col-list">
              ${
                col.items.length === 0
                  ? `<li class="wf-empty">${esc(ov.traceNoOverride)}</li>`
                  : col.items.map((item) => `<li>${esc(item)}</li>`).join('')
              }
            </ul>
            ${idx < 3 ? '<span class="wf-arrow" aria-hidden="true">→</span>' : ''}
          </div>`,
        )
        .join('')}
    </div>
  </section>`;
}
