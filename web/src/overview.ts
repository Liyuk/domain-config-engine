import {
  UI_DICT,
  computeBlastRadiusDiff,
  getCheckoutFaultPreset,
  getDemoScenario,
  lintConfiguration,
  localizeDiagnostic,
  resolveAllForContext,
  type CampaignStage,
  type ChannelCode,
  type CheckoutFaultId,
  type ConfigRule,
  type ConfigValue,
  type CountryCode,
  type LayerRegistry,
  type UiLang,
  type UserStateCode,
} from '../../src/index.ts';

function esc(value: unknown): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export interface OverviewRenderParams {
  registry: LayerRegistry;
  lang: UiLang;
  country: Exclude<CountryCode, 'GLOBAL'>;
  channel: ChannelCode;
  userState: UserStateCode;
  campaignStage: CampaignStage;
  selectedPayMethod: string;
  activeFault: CheckoutFaultId | null;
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

const PAYMENT_LABELS: Record<string, { en: string; zh: string; icon: string }> = {
  card: { en: 'Card', zh: '银行卡', icon: '💳' },
  apple_pay: { en: 'Apple Pay', zh: 'Apple Pay', icon: '' },
  google_pay: { en: 'Google Pay', zh: 'Google Pay', icon: 'G' },
  paypal: { en: 'PayPal', zh: 'PayPal', icon: 'P' },
  konbini: { en: 'Konbini', zh: '便利店 Konbini', icon: '🏪' },
  paynow: { en: 'PayNow', zh: 'PayNow 扫码', icon: '⚡' },
  cod: { en: 'COD', zh: '货到付款 COD', icon: '📦' },
  sepa: { en: 'SEPA', zh: 'SEPA 转账', icon: '🏦' },
};

const DISCLOSURE_LABELS: Record<string, { en: string; zh: string }> = {
  terms_of_service: { en: 'Terms of Service', zh: '服务条款' },
  privacy_notice: { en: 'Privacy Notice', zh: '隐私声明' },
  gdpr_right_to_erasure: { en: 'GDPR Right to Erasure (14-day)', zh: 'GDPR 数据删除权（欧盟）' },
  uk_consumer_rights_2015: { en: 'UK Consumer Rights Act 2015', zh: '英国 2015 消费者权益法' },
  tokushoho_notice: {
    en: 'Tokushoho Statutory Notice (Art. 11 & 12-6)',
    zh: '特定商取引法に基づく表記（第11条・12条の6）',
  },
  kominfo_pse_notice: {
    en: 'Kominfo PSE & PP 80/2019 Bahasa Disclosure',
    zh: '印尼 Kominfo PSE 与 PP 80/2019 披露',
  },
  pdpa_consent_notice: {
    en: 'SG PDPA Consent & IRAS GST UEN Receipt',
    zh: '新加坡 PDPA 同意书与 IRAS GST 发票号',
  },
  app_tracking_transparency: {
    en: 'iOS App Tracking Transparency (ATT)',
    zh: 'iOS App 隐私追踪授权 (ATT)',
  },
};

function formatPriceSample(
  country: Exclude<CountryCode, 'GLOBAL'>,
  currency: string,
  taxMode: string,
  lang: UiLang,
): {
  subtotal: string;
  taxLine: string;
  taxBadge: string;
  total: string;
} {
  const inclusive = taxMode === 'vat_inclusive';
  switch (country) {
    case 'US':
      return {
        subtotal: '$199.00',
        taxLine: lang === 'zh' ? '+ $16.42 预估消费税 (按州)' : '+ $16.42 est. state tax',
        taxBadge: lang === 'zh' ? '税前价 tax_exclusive' : 'Tax Exclusive',
        total: '$215.42',
      };
    case 'UK':
      return inclusive
        ? {
            subtotal: '£165.00',
            taxLine: lang === 'zh' ? '已含 20% VAT (£27.50)' : 'Includes 20% VAT (£27.50)',
            taxBadge: lang === 'zh' ? '含税价 vat_inclusive' : 'VAT Inclusive',
            total: '£165.00',
          }
        : {
            subtotal: '£137.50',
            taxLine: lang === 'zh' ? '+ £27.50 VAT' : '+ £27.50 VAT',
            taxBadge: 'tax_exclusive',
            total: '£165.00',
          };
    case 'JP':
      return inclusive
        ? {
            subtotal: '¥29,800',
            taxLine: lang === 'zh' ? '内消费税 10% (¥2,709) · 零小数' : 'Includes 10% tax (¥2,709) · 0-dec',
            taxBadge: lang === 'zh' ? '含税总额 税込' : 'Tax Inclusive (税込)',
            total: '¥29,800',
          }
        : {
            subtotal: '¥27,091',
            taxLine: lang === 'zh' ? '税前价 (未展示税込)' : 'Pre-tax only (Tax hidden!)',
            taxBadge: lang === 'zh' ? '⚠ 税前展示违规' : '⚠ Tax Hidden (Violation)',
            total: '¥27,091',
          };
    case 'SG':
      return {
        subtotal: 'S$269.00',
        taxLine: lang === 'zh' ? '已含 9% GST (S$22.21)' : 'Includes 9% GST (S$22.21)',
        taxBadge: lang === 'zh' ? '含税价 GST Inclusive' : 'GST Inclusive (9%)',
        total: 'S$269.00',
      };
    case 'ID':
      return {
        subtotal: 'Rp 2.990.000',
        taxLine: lang === 'zh' ? '+ 11% PPN (Rp 328.900)' : '+ 11% PPN VAT (Rp 328.900)',
        taxBadge: lang === 'zh' ? '11% PPN · 印尼盾' : '11% PPN · IDR',
        total: 'Rp 3.318.900',
      };
    default:
      return {
        subtotal: `${currency} 199.00`,
        taxLine: taxMode,
        taxBadge: taxMode,
        total: `${currency} 199.00`,
      };
  }
}

function formatTraceStepValue(key: string, val: ConfigValue, lang: UiLang): string {
  switch (key) {
    case 'commerce.checkout.currency':
      return `${lang === 'zh' ? '币种' : 'Currency'} → ${String(val)}`;
    case 'commerce.tax.display_mode':
      return `${lang === 'zh' ? '税费口径' : 'Tax Display'} → ${
        val === 'vat_inclusive'
          ? lang === 'zh'
            ? '含税展示'
            : 'Tax-Inclusive'
          : lang === 'zh'
            ? '税前展示'
            : 'Tax-Exclusive'
      }`;
    case 'commerce.payment.allowed_methods': {
      const list = Array.isArray(val) ? val.map((m) => PAYMENT_LABELS[m]?.[lang] ?? m) : [];
      return `${lang === 'zh' ? '支付方式' : 'Payments'} → ${list.join(', ')}`;
    }
    case 'commerce.fraud.verification_floor':
      return `${lang === 'zh' ? '3DS/KYC 底线' : '3DS Floor'} → Level ${String(val)}`;
    case 'commerce.cod.max_order_idr':
      return `${lang === 'zh' ? 'COD 上限' : 'COD Cap'} → Rp ${Number(val).toLocaleString('en-US')}`;
    case 'commerce.bnpl.enabled':
      return `${lang === 'zh' ? '分期付款' : 'BNPL'} → ${val ? (lang === 'zh' ? '开启' : 'ON') : lang === 'zh' ? '关闭' : 'OFF'}`;
    case 'commerce.refund.auto_approve_window_hours':
      return `${lang === 'zh' ? '极速退款' : 'Refund Window'} → ${String(val)}h`;
    case 'operations.compliance.disclosures': {
      const items = Array.isArray(val) ? val : [];
      const last = items[items.length - 1];
      return `${lang === 'zh' ? '合规声明' : 'Disclosures'} → +${DISCLOSURE_LABELS[last ?? '']?.[lang] ?? last ?? items.length}`;
    }
    case 'growth.campaign.banner_variant':
      return `${lang === 'zh' ? '活动横幅' : 'Promo Banner'} → ${
        val === 'black_friday_promo'
          ? lang === 'zh'
            ? '黑五大促'
            : 'Black Friday'
          : val === 'vip_priority'
            ? lang === 'zh'
              ? 'VIP 尊享'
              : 'VIP Priority'
            : String(val)
      }`;
    case 'orchestration.checkout.stages':
      return Array.isArray(val) && val.includes('biometric_gate')
        ? lang === 'zh'
          ? '安全门控 → +Face ID 生物验证'
          : 'Security Step → +Face ID Gate'
        : `${lang === 'zh' ? '流程步骤' : 'Stages'} → ${(val as string[]).length} steps`;
    case 'presentation.locale.date_format':
      return `${lang === 'zh' ? '收据日期' : 'Date Format'} → ${String(val)}`;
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
    userState,
    campaignStage,
    selectedPayMethod,
    activeFault,
  } = params;

  const ov = UI_DICT[lang].overview;
  const baseline = getDemoScenario('baseline');
  const faultPreset = activeFault ? getCheckoutFaultPreset(activeFault) : null;
  const activeRules: ConfigRule[] = faultPreset ? faultPreset.rules : baseline.rules;

  // Always resolve the live checkout card from the real engine
  const snap = resolveAllForContext(registry, activeRules, {
    country,
    channel,
    industry: 'retail',
    user_state: userState,
    campaign_stage: campaignStage,
  });

  // Compute CI PR Gate diagnostics & blast radius when fault is active
  const faultLint = faultPreset ? lintConfiguration(registry, faultPreset.rules) : null;
  const faultDiff = faultPreset
    ? computeBlastRadiusDiff(registry, baseline.rules, faultPreset.rules)
    : null;

  const currency = String(snap.by_key['commerce.checkout.currency']?.value ?? 'USD');
  const taxMode = String(snap.by_key['commerce.tax.display_mode']?.value ?? 'tax_exclusive');
  const paymentCell = snap.by_key['commerce.payment.allowed_methods']!;
  const paymentMethods = Array.isArray(paymentCell.value) ? paymentCell.value : ['card'];
  const effectivePayMethod = paymentMethods.includes(selectedPayMethod)
    ? selectedPayMethod
    : (paymentMethods[0] ?? 'card');
  const fraudCell = snap.by_key['commerce.fraud.verification_floor']!;
  const fraudLevel = Number(fraudCell.value ?? 2);
  const bnplEnabled = Boolean(snap.by_key['commerce.bnpl.enabled']?.value);
  const refundHours = Number(snap.by_key['commerce.refund.auto_approve_window_hours']?.value ?? 12);
  const codLimit = Number(snap.by_key['commerce.cod.max_order_idr']?.value ?? 1500000);
  const bannerVariant = String(snap.by_key['growth.campaign.banner_variant']?.value ?? 'evergreen_standard');
  const disclosures = Array.isArray(snap.by_key['operations.compliance.disclosures']?.value)
    ? (snap.by_key['operations.compliance.disclosures']!.value as string[])
    : [];
  const dateFormat = String(snap.by_key['presentation.locale.date_format']?.value ?? 'YYYY-MM-DD');
  const stages = Array.isArray(snap.by_key['orchestration.checkout.stages']?.value)
    ? (snap.by_key['orchestration.checkout.stages']!.value as string[])
    : [];
  const hasBiometric = stages.includes('biometric_gate');

  const pricing = formatPriceSample(country, currency, taxMode, lang);
  const payLabel = PAYMENT_LABELS[effectivePayMethod]?.[lang] ?? effectivePayMethod;
  const formattedDate = dateFormat === 'YYYY年MM月DD日' ? '2026年12月17日' : '2026-12-17';

  // Build 4-layer "Why did this win?" trace from real engine merge_trace across checkout keys
  const traceKeys = [
    'commerce.checkout.currency',
    'commerce.tax.display_mode',
    'commerce.payment.allowed_methods',
    'commerce.fraud.verification_floor',
    'commerce.cod.max_order_idr',
    'commerce.bnpl.enabled',
    'commerce.refund.auto_approve_window_hours',
    'operations.compliance.disclosures',
    'growth.campaign.banner_variant',
    'orchestration.checkout.stages',
    'presentation.locale.date_format',
  ];

  const layerItems: [string[], string[], string[], string[]] = [[], [], [], []];
  for (const key of traceKeys) {
    const cell = snap.by_key[key];
    if (!cell) continue;
    for (const step of cell.sourceProvenance.merge_trace) {
      if (step.action === 'unchanged') continue;
      // Facet overrides (vip / flash_sale) go into column 4 ("Temp Override")
      const hasFacet = step.scope_label.includes('[user=') || step.scope_label.includes('[stage=');
      if (hasFacet) {
        layerItems[3].push(formatTraceStepValue(key, step.resulting_value, lang));
      } else if (step.scope_level === 'default' || step.scope_level === 'global') {
        if (
          key === 'commerce.checkout.currency' ||
          key === 'commerce.fraud.verification_floor' ||
          key === 'commerce.payment.allowed_methods'
        ) {
          if (step.scope_level === 'default' && key === 'commerce.checkout.currency') {
            layerItems[0].push(formatTraceStepValue(key, step.resulting_value, lang));
          } else if (step.scope_level === 'global') {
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

  // Deduplicate keeping last/most specific within each column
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
      scope:
        campaignStage === 'flash_sale' && userState === 'vip'
          ? 'VIP + Black Friday'
          : campaignStage === 'flash_sale'
            ? 'Black Friday'
            : userState === 'vip'
              ? 'VIP'
              : 'baseline',
      items: dedupCol(layerItems[3]),
    },
  ];

  const sdkSnippet = `const cfg = resolveConfig({ country: '${country}', channel: '${channel === 'app' ? 'ios' : 'web'}', tier: '${userState === 'vip' ? 'vip' : 'standard'}'${campaignStage === 'flash_sale' ? ", promo: 'black_friday'" : ''} });`;

  // Render inline CI PR Gate Alert if a fault is active
  let prAlertHtml = '';
  if (faultPreset && faultLint && faultDiff) {
    const errors = faultLint.diagnostics.filter((d) => d.severity === 'error');
    const primaryErr = errors[0];
    const locErr = primaryErr ? localizeDiagnostic(primaryErr, lang) : null;
    const pct = Math.round((faultDiff.changed_cells / faultDiff.total_cells) * 100);
    const marketsStr = faultDiff.affected_markets.join(', ') || faultPreset.targetCountry;

    prAlertHtml = `
      <div class="pr-gate-alert" role="alert" id="sandbox-pr-alert">
        <div class="pr-gate-alert-head">
          <span class="pr-gate-badge">⛔ ${esc(ov.prAlertBlocked)}</span>
          <div class="pr-gate-codes">
            ${errors.map((e) => `<code class="pr-err-code">${esc(e.code)}</code>`).join('')}
          </div>
        </div>
        <div class="pr-gate-alert-body">
          <div class="pr-gate-row">
            <strong>${esc(ov.prAlertInvariantLabel)}:</strong>
            <span>${esc(locErr?.message ?? primaryErr?.message ?? 'Guardrail violation')}</span>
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
  const faultIds: CheckoutFaultId[] = ['skip_3ds_uk', 'hide_tax_jp', 'raise_cod_id'];

  const fraudText =
    fraudLevel >= 3
      ? lang === 'zh'
        ? `🔒 强制 EMV 3DS 2.0 认证 (底线等级 ${fraudLevel})`
        : `🔒 EMV 3DS 2.0 Mandatory (Floor ${fraudLevel})`
      : lang === 'zh'
        ? `🛡️ 标准 3DS / SCA 验证 (底线等级 ${fraudLevel})`
        : `🛡️ 3DS / SCA Verified (Floor ${fraudLevel})`;

  const promoBannerText =
    bannerVariant === 'black_friday_promo'
      ? lang === 'zh'
        ? '🔥 黑五大促生效中 · 全场支持免息分期 (3DS 风控不降级)'
        : '🔥 Black Friday Promo Active · 0% BNPL Enabled (3DS Floor Preserved)'
      : bannerVariant === 'vip_priority'
        ? lang === 'zh'
          ? '★ VIP 会员通道 · 72 小时极速自助退款'
          : '★ VIP Priority Checkout · 72h Instant Refund Window'
        : null;

  return `
  <section class="hook-strip" id="overview-hero">
    <span class="hook-badge">${esc(ov.hookBadge)}</span>
    <h2 class="hook-line">${esc(ov.hookLine)}</h2>
    <div class="hook-meta">${esc(ov.hookMeta)}</div>
  </section>

  <div class="workbench-grid">
    <!-- Left Column: Controls + Try Breaking Production -->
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
            <div class="control-label-row">${esc(ov.customerLabel)}</div>
            <div class="pill-group">
              <button class="pill-btn ${userState !== 'vip' ? 'active' : ''}" data-sandbox-tier="anonymous">${esc(ov.tierStandard)}</button>
              <button class="pill-btn ${userState === 'vip' ? 'active' : ''}" data-sandbox-tier="vip">★ ${esc(ov.tierVip)}</button>
            </div>
          </div>
        </div>

        <div class="sandbox-control-block">
          <div class="control-label-row">${esc(ov.promoLabel)}</div>
          <label class="promo-switch-row ${campaignStage === 'flash_sale' ? 'active' : ''}">
            <input type="checkbox" data-sandbox-promo="toggle" ${campaignStage === 'flash_sale' ? 'checked' : ''}>
            <span>🔥 ${esc(ov.promoSwitch)}</span>
          </label>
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

    <!-- Right Column: Live Mini Checkout Card -->
    <div class="workbench-right">
      <section class="panel checkout-preview-panel">
        <div class="checkout-preview-top">
          <div>
            <h2>${esc(ov.checkoutCardTitle)}</h2>
            <p class="muted">${esc(ov.checkoutCardSub)}</p>
          </div>
          <span class="checkout-context-pill mono">
            ${COUNTRY_META[country].flag} ${country} · ${channel === 'app' ? 'iOS App' : 'Web'} · ${userState === 'vip' ? 'VIP' : 'Std'}
          </span>
        </div>

        ${
          faultPreset
            ? `<div class="checkout-guard-banner">🛡️ ${esc(ov.checkoutBlockedPreviewWarn)}</div>`
            : ''
        }

        <div class="mini-checkout-card">
          ${
            promoBannerText
              ? `<div class="checkout-promo-strip">${esc(promoBannerText)}</div>`
              : ''
          }

          <div class="checkout-item-row">
            <div>
              <div class="checkout-item-title">${esc(ov.checkoutItemName)}</div>
              <div class="checkout-item-sku mono">${esc(ov.checkoutItemSku)}</div>
            </div>
            <div class="checkout-currency-tag mono">${esc(currency)}</div>
          </div>

          <div class="checkout-totals">
            <div class="checkout-line">
              <span>${esc(ov.checkoutSubtotalLabel)}</span>
              <span class="mono">${esc(pricing.subtotal)}</span>
            </div>
            <div class="checkout-line">
              <span>
                ${esc(ov.checkoutTaxLabel)}
                <span class="tax-mode-pill ${faultPreset?.id === 'hide_tax_jp' && country === 'JP' ? 'tax-warn' : ''}">${esc(pricing.taxBadge)}</span>
              </span>
              <span class="mono muted">${esc(pricing.taxLine)}</span>
            </div>
            <div class="checkout-line checkout-total-row">
              <strong>${esc(ov.checkoutTotalLabel)}</strong>
              <strong class="mono checkout-total-val">${esc(pricing.total)}</strong>
            </div>
          </div>

          <div class="checkout-section">
            <div class="checkout-section-head">
              <span>${esc(ov.checkoutPayMethodsLabel)}</span>
              ${
                bnplEnabled
                  ? `<span class="bnpl-pill">✓ ${esc(ov.checkoutBnplBadge)}</span>`
                  : ''
              }
            </div>
            <div class="pay-method-pills">
              ${paymentMethods
                .map((m) => {
                  const meta = PAYMENT_LABELS[m] ?? { en: m, zh: m, icon: '💳' };
                  const isSel = effectivePayMethod === m;
                  return `<button class="pay-method-pill ${isSel ? 'selected' : ''}" data-select-pay-method="${esc(m)}">${meta.icon} ${esc(meta[lang])}</button>`;
                })
                .join('')}
            </div>
            ${
              country === 'ID' && paymentMethods.includes('cod')
                ? `<div class="cod-note ${faultPreset?.id === 'raise_cod_id' ? 'cod-warn' : ''}">
                    ${esc(ov.checkoutCodLimitNote(`Rp ${codLimit.toLocaleString('en-US')}`))}
                  </div>`
                : ''
            }
          </div>

          <div class="checkout-section">
            <div class="checkout-section-head">
              <span>${esc(ov.checkoutFraudBadgeLabel)}</span>
              <span class="mono muted">${esc(ov.checkoutRefundLabel(refundHours))}</span>
            </div>
            <div class="security-badges">
              <span class="security-badge ${fraudCell.sourceProvenance.lock_reason ? 'security-clamped' : ''}">${esc(fraudText)}</span>
              ${hasBiometric ? `<span class="security-badge bio">🔐 ${esc(ov.checkoutBiometricBadge)}</span>` : ''}
            </div>
          </div>

          <button class="checkout-pay-cta" type="button" data-action="noop-pay-preview">
            ${esc(ov.checkoutPayCta(pricing.total, payLabel))}
          </button>

          <div class="checkout-receipt-footer">
            <div class="receipt-footer-title">
              <span>${esc(ov.checkoutReceiptFooterTitle)}</span>
              <span class="mono">${esc(formattedDate)}</span>
            </div>
            <div class="receipt-disclosures">
              ${disclosures
                .map((d) => `<span class="disclosure-chip">${esc(DISCLOSURE_LABELS[d]?.[lang] ?? d)}</span>`)
                .join('')}
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>

  <!-- Clean Bottom Trace: Why did this win? -->
  <section class="panel trace-panel" id="why-did-this-win">
    <div class="panel-header">
      <div>
        <h2>${esc(ov.traceTitle)}</h2>
        <p class="muted">${esc(ov.traceSubtitle)}</p>
      </div>
      <button class="btn btn-indigo-outline" data-action="open-sandbox-in-explorer">${esc(ov.traceInspectMatrixBtn)}</button>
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
