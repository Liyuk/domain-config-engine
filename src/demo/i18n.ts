import type {
  BlastRadius,
  ConfigLayer,
  DomainName,
  IndustryCode,
  LintDiagnostic,
  MergeAction,
  MergeTraceStep,
  ReleaseAuditEvent,
  ReleaseState,
  RiskTier,
  ShadowedValue,
  UserStateCode,
} from '../types.ts';
import type { CheckoutFaultId, DemoScenarioId } from './dataset.ts';

export type UiLang = 'en' | 'zh';

export interface UiDictionary {
  pageTitle: string;
  subtitle: string;
  githubRepo: string;
  darkMode: string;
  lightMode: string;
  langToggleLabel: string;
  resetDemo: string;
  navAriaLabel: string;
  tabs: {
    overview: string;
    explorer: string;
    guardrails: string;
    release: string;
  };
  overview: {
    hookBadge: string;
    hookLine: string;
    hookMeta: string;
    controlsTitle: string;
    controlsSubtitle: string;
    countryLabel: string;
    channelLabel: string;
    channelWeb: string;
    channelApp: string;
    customerLabel: string;
    tierStandard: string;
    tierVip: string;
    promoLabel: string;
    promoSwitch: string;
    faultTitle: string;
    faultSubtitle: string;
    faultButtons: Record<
      CheckoutFaultId,
      {
        label: string;
        tag: string;
        ruleHint: string;
      }
    >;
    prAlertBlocked: string;
    prAlertInvariantLabel: string;
    prAlertBlastLabel: string;
    prAlertTrafficText: (changed: number, total: number, pct: number, markets: string) => string;
    prAlertRevertBtn: string;
    prAlertInspectBtn: string;
    checkoutCardTitle: string;
    checkoutCardSub: string;
    checkoutItemName: string;
    checkoutItemSku: string;
    checkoutSubtotalLabel: string;
    checkoutTaxLabel: string;
    checkoutTotalLabel: string;
    checkoutPayMethodsLabel: string;
    checkoutSelectedMethodNote: (method: string) => string;
    checkoutBnplBadge: string;
    checkoutCodLimitNote: (limitFormatted: string) => string;
    checkoutFraudBadgeLabel: string;
    checkoutBiometricBadge: string;
    checkoutPayCta: (total: string, method: string) => string;
    checkoutBlockedPreviewWarn: string;
    checkoutReceiptFooterTitle: string;
    checkoutRefundLabel: (hours: number) => string;
    traceTitle: string;
    traceSubtitle: string;
    traceInspectMatrixBtn: string;
    traceSdkLabel: string;
    traceLayerLabels: readonly [string, string, string, string];
    traceNoOverride: string;
    workedSteps: readonly {
      stepTitle: string;
      scopeTag: string;
      explanation: string;
    }[];
    marketRows: readonly {
      countryCode: 'US' | 'UK' | 'JP' | 'ID' | 'SG';
      market: string;
      currencyMinor: string;
      paymentAsync: string;
      taxDisplay: string;
      statutoryFloor: string;
    }[];
  };
  explorer: {
    market: string;
    channel: string;
    industry: string;
    userState: string;
    campaignStage: string;
    domain: string;
    allDomains: string;
    scenario: string;
    kpiContextLabel: string;
    kpiLinterLabel: string;
    kpiLinterSub: string;
    kpiCostLabel: string;
    kpiCostBad: string;
    kpiCostOk: string;
    kpiSilentLabel: string;
    kpiSilentBad: string;
    kpiSilentOk: string;
    kpiPromoLabel: string;
    kpiPromoSub: (n: number) => string;
    pass: string;
    fail: string;
    errShort: string;
    warnShort: string;
    cellUnit: string;
    keyUnit: string;
    snapshotTitle: string;
    snapshotSub: string;
    colKey: string;
    colDomain: string;
    colStrategy: string;
    colBlast: string;
    colValue: string;
    colScope: string;
    guardrailTriggered: string;
    ownerLabel: string;
    domainLabel: string;
    ttlLabel: string;
    effectiveLabel: string;
    winningScopeLabel: string;
    blastRadiusLabel: string;
    blockedExpansionTitle: string;
    blockedExpansionBody: (items: string) => string;
    lockedFloorTitle: string;
    subtabProvenance: string;
    subtabContract: string;
    subtabOfrep: string;
    inputLabel: string;
    resultLabel: string;
    shadowedTitle: string;
    contractIntro: string;
    ofrepIntro: string;
  };
  guardrails: {
    presetsLabel: string;
    presetLabels: {
      uk_payment_narrowing: string;
      silent_200: string;
      shadow_tx: string;
      cross_domain: string;
      uk_bnpl_rollout: string;
      promoted: string;
      baseline: string;
    };
    editorKey: string;
    editorDomain: string;
    editorScope: string;
    editorScopePlaceholder: string;
    editorValue: string;
    simulateBtn: string;
    invalidJson: string;
    kpiImpacted: string;
    kpiImpactedSub: string;
    kpiCritical: string;
    kpiCriticalSub: (n: number) => string;
    kpiSilent: string;
    kpiSilentBad: string;
    kpiSilentOk: string;
    kpiGate: string;
    kpiGateApproved: string;
    kpiGateBlocked: (n: number) => string;
    kpiGateSub: (markets: string) => string;
    kpiCostLabel: string;
    kpiCostBad: string;
    kpiCostOk: string;
    matrixTitle: string;
    matrixSub: string;
    colMarket: string;
    colColumns: readonly string[];
    statusSilent200: string;
    statusUnchanged: string;
    statusDiff: (n: number, risk: string) => string;
    badgeBlockedExp: string;
    badgeFloorClamped: string;
    detailTitle: string;
    detailNoDiff: string;
    colDiffKey: string;
    colDiffRisk: string;
    colDiffBefore: string;
    colDiffAfter: string;
    colDiffNotes: string;
    noteBlockedExp: (items: string) => string;
    noteCleanDiff: string;
    linterTitle: string;
    linterSub: string;
    remediationLabel: string;
    triageLabel: string;
    costTitle: string;
    costSub: string;
    colRuleId: string;
    colDepth: string;
    colXDom: string;
    colExpr: string;
    colTotal: string;
    promoTitle: string;
    promoSub: string;
    promoEmpty: string;
    promoMarkets: (n: number, list: string) => string;
    promoBtn: string;
    promoNotice: (key: string, markets: string, count: number) => string;
  };
  release: {
    presetsLabel: string;
    presetLabels: {
      uk_bnpl_rollout: string;
      jp_date_low: string;
      silent_200: string;
    };
    title: string;
    releaseLabel: string;
    riskLabel: string;
    twoPersonLabel: string;
    yes: string;
    no: string;
    btnValidate: string;
    btnAgentApprove: string;
    btnApproveDomain: string;
    btnApproveRegion: string;
    btnRollout: string;
    btnCanaryPass: string;
    btnCanaryFail: string;
    btnRollback: string;
    btnRevise: string;
    domainApprovalLabel: string;
    regionalApprovalLabel: string;
    pending: string;
    notRequiredLow: string;
    targetSnapshot: string;
    activeSnapshot: string;
    none: string;
    rollbackMttr: (ms: number) => string;
    auditTitle: string;
    ofrepTitle: string;
    ofrepSub: string;
    ofrepWebSuffix: string;
    notices: {
      rejected: (reason: string) => string;
      validatedPass: (state: string) => string;
      lowRiskScheduled: string;
      awaitingRegional: string;
      twoPersonComplete: string;
      canaryLive: string;
      canaryPassed: string;
      canaryBreach: (ms: number) => string;
      manualRollback: (ms: number) => string;
      revisedDraft: string;
    };
    jpLowTitle: string;
  };
  prGate: {
    openBtn: string;
    modalTitle: string;
    modalSubtitle: string;
    closeBtn: string;
    workflowTitle: string;
    workflowPath: string;
    workflowDesc: string;
    copyWorkflowBtn: string;
    cliTitle: string;
    cliDesc: string;
    copyCliBtn: string;
    copiedBtn: string;
  };
}

export const UI_DICT: Record<UiLang, UiDictionary> = {
  en: {
    pageTitle: 'domain-config-engine — Multi-Country Checkout Config & CI PR Guardrails',
    subtitle:
      'Multi-country checkout rules · Live market preview · CI PR guardrails · Safe canary rollbacks',
    githubRepo: 'GitHub Repo',
    darkMode: 'Dark Mode',
    lightMode: 'Light Mode',
    langToggleLabel: '中文 / EN',
    resetDemo: 'Reset Demo',
    navAriaLabel: 'Workbench sections',
    tabs: {
      overview: '1. Live Checkout Sandbox',
      explorer: '2. Config Matrix & PR Diff',
      guardrails: '3. CI Guardrails & Schema Rules',
      release: '4. Canary & Rollback Audit',
    },
    overview: {
      hookBadge: 'MULTI-COUNTRY CHECKOUT SANDBOX',
      hookLine:
        "Stop scattering if (country === 'JP' && app === 'ios') across code — preview exact checkout rules per market and block bad config PRs before deploy.",
      hookMeta: '5 markets (US/UK/JP/SG/ID) · Zero runtime deps · GitHub Action PR gate',
      controlsTitle: '1. Pick Market, Surface & Promo Context',
      controlsSubtitle: 'Switch any country or toggle below — the checkout card updates live from the config engine.',
      countryLabel: 'Country / Market',
      channelLabel: 'Channel',
      channelWeb: 'Web',
      channelApp: 'iOS App',
      customerLabel: 'Customer Tier',
      tierStandard: 'Standard',
      tierVip: 'VIP',
      promoLabel: 'Promo Override',
      promoSwitch: 'Black Friday / Promo Override',
      faultTitle: '2. Try Breaking Production',
      faultSubtitle: 'Click a dangerous config PR below to see the exact CI guardrail block it before deploy:',
      faultButtons: {
        skip_3ds_uk: {
          label: 'Skip 3DS in UK/EU',
          tag: 'PSD2 SCA',
          ruleHint: 'Sets UK verification_floor = 0',
        },
        hide_tax_jp: {
          label: 'Hide Tax Total in Japan',
          tag: 'JP Tax Law',
          ruleHint: 'Sets JP tax_display = tax_exclusive',
        },
        raise_cod_id: {
          label: 'Raise ID Cash-on-Delivery Limit Without KYC',
          tag: 'Risk Ceiling',
          ruleHint: 'Sets ID COD = Rp 15M & floor = 1',
        },
      },
      prAlertBlocked: 'CI PR GATE BLOCKED',
      prAlertInvariantLabel: 'Violated Invariant',
      prAlertBlastLabel: 'Blast Radius',
      prAlertTrafficText: (changed, total, pct, markets) =>
        `${changed} / ${total} matrix cells affected (${pct}% of checkout traffic · Market: ${markets})`,
      prAlertRevertBtn: 'Revert Safe Config',
      prAlertInspectBtn: 'Inspect in CI Guardrails →',
      checkoutCardTitle: 'Live Mini Checkout Card',
      checkoutCardSub: 'Exact checkout experience your customer sees for this market & channel',
      checkoutItemName: 'Studio ANC Wireless Headphones',
      checkoutItemSku: 'SKU-ANC-400 · Qty 1',
      checkoutSubtotalLabel: 'Subtotal',
      checkoutTaxLabel: 'Tax & Display Mode',
      checkoutTotalLabel: 'Total Due',
      checkoutPayMethodsLabel: 'Allowed Payment Methods',
      checkoutSelectedMethodNote: (method) => `Selected rail: ${method}`,
      checkoutBnplBadge: '0% BNPL Installments Enabled',
      checkoutCodLimitNote: (limitFormatted) => `COD cap: ${limitFormatted} (KYC floor ≥ 2)`,
      checkoutFraudBadgeLabel: 'Security & Verification',
      checkoutBiometricBadge: 'Face ID Biometric Gate (iOS)',
      checkoutPayCta: (total, method) => `Pay ${total} via ${method}`,
      checkoutBlockedPreviewWarn: 'Bad PR blocked before deploy — guarded production behavior shown below',
      checkoutReceiptFooterTitle: 'Localized Legal Receipt Footer',
      checkoutRefundLabel: (hours) => `Instant self-serve refund window: ${hours}h`,
      traceTitle: 'Why did this win?',
      traceSubtitle: 'Only the rules overridden or narrowed at each layer (zero rule-ID leaks to checkout code):',
      traceInspectMatrixBtn: 'Inspect All 17 Keys in Config Matrix →',
      traceSdkLabel: '1-Line SDK Call',
      traceLayerLabels: [
        '1. Global Default',
        '2. Country / Region',
        '3. Channel Surface',
        '4. Temp Override',
      ],
      traceNoOverride: 'No changes at this layer',
      workedSteps: [
        {
          stepTitle: 'Global Default',
          scopeTag: 'global',
          explanation: 'Registers supported payment rails, base USD currency, and mandatory 3DS floor = 2.',
        },
        {
          stepTitle: 'Region / Country',
          scopeTag: 'country:UK',
          explanation: 'UK sets GBP, 20% VAT-inclusive pricing, and drops SEPA via restricted_intersect.',
        },
        {
          stepTitle: 'Channel Surface',
          scopeTag: 'channel:ios',
          explanation: 'iOS adds Face ID biometric step and App Store ATT privacy notice.',
        },
        {
          stepTitle: 'Temp Override',
          scopeTag: 'promo / vip',
          explanation: 'VIP gives 72h instant refund; Black Friday enables 0% BNPL without lowering 3DS floor.',
        },
      ],
      marketRows: [
        {
          countryCode: 'US',
          market: 'US (NA)',
          currencyMinor: 'USD (2 dec; $0.50 min)',
          paymentAsync: 'Card + Apple Pay + Google Pay + PayPal',
          taxDisplay: 'Tax-exclusive (estimated at checkout)',
          statutoryFloor: '3DS Floor = 2 · Terms & Privacy',
        },
        {
          countryCode: 'UK',
          market: 'UK (EU)',
          currencyMinor: 'GBP (2 dec; £0.30 min)',
          paymentAsync: 'Card + Apple Pay + PayPal (SEPA dropped)',
          taxDisplay: 'VAT-inclusive (20% VAT)',
          statutoryFloor: 'PSD2 3DS ≥ 2 · GDPR + UK CRA 2015',
        },
        {
          countryCode: 'JP',
          market: 'JP (APAC)',
          currencyMinor: 'JPY (0-decimal; ¥29,800)',
          paymentAsync: 'Card + Apple Pay + Konbini',
          taxDisplay: 'Tax-inclusive 税込 (10% consumption tax)',
          statutoryFloor: 'EMV 3DS Floor = 3 · Tokushoho notice',
        },
        {
          countryCode: 'SG',
          market: 'SG (APAC)',
          currencyMinor: 'SGD (2 dec; S$0.50 min)',
          paymentAsync: 'Card + Apple Pay + Google Pay + PayNow + PayPal',
          taxDisplay: 'GST-inclusive (9% GST)',
          statutoryFloor: '3DS Floor = 2 · PDPA consent notice',
        },
        {
          countryCode: 'ID',
          market: 'ID (APAC)',
          currencyMinor: 'IDR (Rp 2.990.000)',
          paymentAsync: 'Card + Google Pay + COD (no COD on digital)',
          taxDisplay: '11% PPN (VAT)',
          statutoryFloor: 'COD cap Rp 1.5M · Kominfo PSE notice',
        },
      ],
    },
    explorer: {
      market: 'Country',
      channel: 'Channel',
      industry: 'Product Type',
      userState: 'Customer Tier',
      campaignStage: 'Campaign',
      domain: 'Team / Domain',
      allDomains: 'All 5 Teams',
      scenario: 'PR Scenario',
      kpiContextLabel: 'Active Checkout Context',
      kpiLinterLabel: 'CI Guardrail Check',
      kpiLinterSub: 'Schema, ACL & statutory check',
      kpiCostLabel: 'Rule Complexity Score',
      kpiCostBad: 'Hidden pricing script blocked',
      kpiCostOk: 'Clean declarative rules',
      kpiSilentLabel: 'Broken Checkout Risk',
      kpiSilentBad: 'Missing price/currency field',
      kpiSilentOk: 'All checkout fields intact',
      kpiPromoLabel: 'Duplicate Country Rules (≥3)',
      kpiPromoSub: (n) => `${n} country/region overrides active`,
      pass: 'PASS',
      fail: 'BLOCKED',
      errShort: 'err',
      warnShort: 'warn',
      cellUnit: 'market(s)',
      keyUnit: 'key(s)',
      snapshotTitle: 'Resolved Checkout & Storefront Rules',
      snapshotSub:
        'Click any rule below to inspect how Global → Region → Country → Channel resolved it and export the clean app JSON.',
      colKey: 'Config Key',
      colDomain: 'Owning Team',
      colStrategy: 'Merge Rule',
      colBlast: 'Impact',
      colValue: 'Resolved Value',
      colScope: 'Winner',
      guardrailTriggered: 'Guardrail Fired',
      ownerLabel: 'Owner',
      domainLabel: 'Team',
      ttlLabel: 'Review Date',
      effectiveLabel: 'Final Resolved Value',
      winningScopeLabel: 'Winning Layer',
      blastRadiusLabel: 'Impact Area',
      blockedExpansionTitle: 'Blocked Unauthorized Payment Rail:',
      blockedExpansionBody: (items) =>
        `Country rule tried adding [${items}] which is missing from parent allowlist.`,
      lockedFloorTitle: 'Safety Floor Enforced:',
      subtabProvenance: 'Override Trace',
      subtabContract: 'Checkout App DTO',
      subtabOfrep: 'OFREP v1 Flag',
      inputLabel: 'Rule Input',
      resultLabel: 'Merged Output',
      shadowedTitle: 'Overridden / Narrowed Parent Values',
      contractIntro:
        'Clean JSON delivered to checkout/storefront services (internal rule IDs stripped; keyed by context_hash):',
      ofrepIntro: 'Standard OpenFeature OFREP v1 response for this config key:',
    },
    guardrails: {
      presetsLabel: 'Load Fault / PR Scenario:',
      presetLabels: {
        uk_payment_narrowing: 'UK Rogue Crypto + ID 3DS Bypass',
        silent_200: 'Missing Price Field (Silent 200)',
        shadow_tx: 'Inline Promo Formula (Blocked)',
        cross_domain: 'Growth Overwrites JPY Currency',
        uk_bnpl_rollout: 'UK BNPL Launch + Refund Merge',
        promoted: 'Merge 3-Country Refund Rule',
        baseline: 'Healthy Production Config',
      },
      editorKey: 'Config Key',
      editorDomain: 'Author Team',
      editorScope: 'Target Scope',
      editorScopePlaceholder: 'US / UK / JP / web',
      editorValue: 'Proposed JSON Value',
      simulateBtn: 'Run PR Diff & Guardrails',
      invalidJson: 'Invalid JSON value',
      kpiImpacted: 'Checkout Contexts Changed',
      kpiImpactedSub: '5 Countries × 3 Product Types × 2 Channels',
      kpiCritical: 'Money / Safety Cells Hit',
      kpiCriticalSub: (n) => `High-impact cells: ${n}`,
      kpiSilent: 'Broken Checkout Cards',
      kpiSilentBad: 'Blocked before deploy',
      kpiSilentOk: 'Zero broken cards',
      kpiGate: 'CI PR Merge Gate',
      kpiGateApproved: 'PASSED',
      kpiGateBlocked: (n) => `BLOCKED (${n} err)`,
      kpiGateSub: (markets) => `Markets touched: ${markets}`,
      kpiCostLabel: 'Max Rule Complexity',
      kpiCostBad: 'Move math into billing service',
      kpiCostOk: 'Clean declarative config (≤ 20)',
      matrixTitle: '30-Cell Blast-Radius Diff (Country × Product Type × Channel)',
      matrixSub:
        'See every market affected by a PR before merging. Click any cell for exact Before vs. After checkout values.',
      colMarket: 'Market',
      colColumns: [
        'Retail · iOS',
        'Retail · Web',
        'Digital · iOS',
        'Digital · Web',
        'B2B · iOS',
        'B2B · Web',
      ],
      statusSilent200: 'PRICE MISSING',
      statusUnchanged: 'No Change',
      statusDiff: (n, risk) => `${n} changed (${risk})`,
      badgeBlockedExp: 'Rail Blocked',
      badgeFloorClamped: 'Floor Clamped',
      detailTitle: 'Cell Diff Detail',
      detailNoDiff: 'No config values changed for this checkout context.',
      colDiffKey: 'Config Key',
      colDiffRisk: 'Impact',
      colDiffBefore: 'Before (Production)',
      colDiffAfter: 'After (PR)',
      colDiffNotes: 'CI Guardrail Notes',
      noteBlockedExp: (items) => `Blocked unauthorized addition: ${items}`,
      noteCleanDiff: 'Safe diff',
      linterTitle: 'CI Guardrail Diagnostics (dce lint)',
      linterSub:
        'Blocks inline pricing formulas, missing product card prices, cross-team writes, missing owners/TTLs, and statutory tax/3DS violations.',
      remediationLabel: 'Fix:',
      triageLabel: 'Route to →',
      costTitle: 'Rule Complexity Budget (Max = 20)',
      costSub: 'Prevents config files from turning into unmaintainable pricing scripts.',
      colRuleId: 'Rule ID',
      colDepth: 'Depth',
      colXDom: 'X-Team',
      colExpr: 'Script',
      colTotal: 'Score',
      promoTitle: 'Duplicate Country Rules Ready to Merge (≥ 3 Markets)',
      promoSub:
        'When 3+ countries copy the exact same rule (like 24h instant refunds), promote it back to Global Default.',
      promoEmpty: 'No duplicate country rules need cleanup right now.',
      promoMarkets: (n, list) => `Copied in ${n} markets: ${list}`,
      promoBtn: 'Promote to Global Default',
      promoNotice: (key, markets, count) =>
        `Promoted "${key}" from [${markets}] into Global Default — retired ${count} duplicate country rule(s).`,
    },
    release: {
      presetsLabel: 'Release Candidate:',
      presetLabels: {
        uk_bnpl_rollout: 'UK BNPL Launch (2-Person Sign-Off)',
        jp_date_low: 'JP Receipt Date Format (1-Person)',
        silent_200: 'Broken Card Missing Price (Auto-Blocked)',
      },
      title: 'Canary Rollout, Two-Person Sign-Off & Instant Rollback',
      releaseLabel: 'Change',
      riskLabel: 'Impact:',
      twoPersonLabel: '2-Person Sign-Off:',
      yes: 'REQUIRED',
      no: '1-PERSON',
      btnValidate: '1. Run CI Checks → Validating',
      btnAgentApprove: 'Test AI Bot Approval (Must Block)',
      btnApproveDomain: '2a. Payments Owner Sign-Off',
      btnApproveRegion: '2b. UK/EU Lead Sign-Off',
      btnRollout: '3. Start 10% Canary',
      btnCanaryPass: '4a. Metrics Healthy → Promote 100%',
      btnCanaryFail: '4b. Simulate Missing Price → Auto Rollback',
      btnRollback: 'Instant Rollback',
      btnRevise: 'Edit & Reopen Draft',
      domainApprovalLabel: 'Team Owner Sign-Off:',
      regionalApprovalLabel: 'Regional Lead Sign-Off:',
      pending: 'Pending',
      notRequiredLow: 'Not required (low risk)',
      targetSnapshot: 'Candidate Hash:',
      activeSnapshot: 'Live Production Hash:',
      none: 'none',
      rollbackMttr: (ms) => `Rollback Time: ${ms}ms`,
      auditTitle: 'Release Audit Log',
      ofrepTitle: 'Live Production Snapshot → OpenFeature / OFREP v1',
      ofrepSub: 'Standard OFREP JSON consumed by checkout SDKs with zero vendor lock-in.',
      ofrepWebSuffix: 'Web',
      notices: {
        rejected: (reason) => `Blocked by CI checks: ${reason}`,
        validatedPass: (state) => `CI checks passed → ${state}`,
        lowRiskScheduled: 'Low-risk single sign-off complete → Scheduled.',
        awaitingRegional: 'Team owner approved. Waiting for a second distinct regional lead.',
        twoPersonComplete: '2-person sign-off complete (alice.commerce + claire.eu) → Scheduled.',
        canaryLive: 'Canary live on 10% of checkout traffic; watching 5xx and missing-price alerts.',
        canaryPassed: 'Canary healthy (0 silent price drops) → Promoted to Active!',
        canaryBreach: (ms) =>
          `Canary Alert (17 checkouts missing price despite 0.03% 5xx) → Auto-rolled back in ${ms}ms!`,
        manualRollback: (ms) => `Restored previous safe production snapshot in ${ms}ms.`,
        revisedDraft: 'Reopened in Draft with fixed rules.',
      },
      jpLowTitle: 'JP Receipt Date Format Tweak (Low Risk)',
    },
    prGate: {
      openBtn: 'CI PR Gate Snippet',
      modalTitle: 'Add CI PR Guardrails to Your Repo',
      modalSubtitle:
        'Drop this GitHub Actions workflow into your repository to block missing prices, 3DS bypasses, tax violations, and cross-team edits before merge.',
      closeBtn: 'Close',
      workflowTitle: '1. GitHub Actions Workflow',
      workflowPath: '.github/workflows/dce-lint.yml',
      workflowDesc:
        'Copy from examples/github-action/dce-lint.yml. Runs dce lint --strict and 30-cell checkout blast-radius diff on every pull request.',
      copyWorkflowBtn: 'Copy Workflow YAML',
      cliTitle: '2. Local / CI CLI Commands',
      cliDesc:
        'Run via npx dce (when installed) or zero-install npx --package=domain-config-engine@^1.3.0 dce.',
      copyCliBtn: 'Copy CLI Commands',
      copiedBtn: 'Copied ✓',
    },
  },
  zh: {
    pageTitle: 'domain-config-engine — 多国结账配置演练台与 CI 门禁',
    subtitle: '多国家结账规则 · 实时结账页预览 · CI PR 自动拦截 · 灰度与秒级回滚',
    githubRepo: 'GitHub 仓库',
    darkMode: '深色模式',
    lightMode: '浅色模式',
    langToggleLabel: '中文 / EN',
    resetDemo: '重置演示',
    navAriaLabel: '工作台页签导航',
    tabs: {
      overview: '1. 多国结账演练台',
      explorer: '2. 配置矩阵与覆盖明细',
      guardrails: '3. CI 护栏与爆炸半径',
      release: '4. 灰度发布与回滚审计',
    },
    overview: {
      hookBadge: '多国结账配置演练台',
      hookLine:
        "别再在业务代码里到处写 if (country === 'JP' && app === 'ios') — 按国家实时预览结账规则，并在上线前自动拦截错误配置 PR。",
      hookMeta: '覆盖 5 大市场 (US/UK/JP/SG/ID) · 零运行时依赖 · GitHub Action PR 门禁',
      controlsTitle: '1. 切换国家、端类型与大促上下文',
      controlsSubtitle: '点击任意国家或开关，右侧迷你结账页面由配置引擎实时算出来。',
      countryLabel: '国家 / 市场',
      channelLabel: '端类型',
      channelWeb: 'Web 网页',
      channelApp: 'iOS App',
      customerLabel: '客户等级',
      tierStandard: '普通用户',
      tierVip: 'VIP 会员',
      promoLabel: '临时覆盖',
      promoSwitch: '黑五大促 / 活动临时覆盖',
      faultTitle: '2. 故意改坏试一试',
      faultSubtitle: '点击下方危险配置 PR，看 CI 护栏如何在上线前直接拦住：',
      faultButtons: {
        skip_3ds_uk: {
          label: '强行关闭英国 3DS 验证',
          tag: 'PSD2 SCA',
          ruleHint: '试图将英国 verification_floor 降为 0',
        },
        hide_tax_jp: {
          label: '日本站关闭含税展示',
          tag: '総額表示法',
          ruleHint: '试图将日本 tax_display 改为税前价',
        },
        raise_cod_id: {
          label: '印尼免实名拉高货到付款上限',
          tag: '风控上限',
          ruleHint: '试图将印尼 COD 拉高到 1500 万且跳过 KYC',
        },
      },
      prAlertBlocked: 'CI PR 门禁已拦截',
      prAlertInvariantLabel: '违反的不变量',
      prAlertBlastLabel: '波及范围',
      prAlertTrafficText: (changed, total, pct, markets) =>
        `波及 ${changed} / ${total} 个矩阵单元（影响约 ${pct}% 结账组合流量 · 市场：${markets}）`,
      prAlertRevertBtn: '一键恢复安全配置',
      prAlertInspectBtn: '去 CI 护栏矩阵查看详情 →',
      checkoutCardTitle: '用户实际看到的结账页面长这样',
      checkoutCardSub: '根据当前国家、端与客群配置实时渲染的结账卡片预览',
      checkoutItemName: 'Studio 主动降噪无线耳机',
      checkoutItemSku: 'SKU-ANC-400 · 数量 1',
      checkoutSubtotalLabel: '商品小计',
      checkoutTaxLabel: '税费展示口径',
      checkoutTotalLabel: '应付总额',
      checkoutPayMethodsLabel: '可用支付方式（可点击切换）',
      checkoutSelectedMethodNote: (method) => `当前选用：${method}`,
      checkoutBnplBadge: '已开启 0 息分期付款 (BNPL)',
      checkoutCodLimitNote: (limitFormatted) => `货到付款上限：${limitFormatted}（须 KYC ≥ 2）`,
      checkoutFraudBadgeLabel: '安全与风控校验',
      checkoutBiometricBadge: 'iOS 面容生物识别验证',
      checkoutPayCta: (total, method) => `使用 ${method} 支付 ${total}`,
      checkoutBlockedPreviewWarn: '危险 PR 已被上线前拦截 — 下方展示受护栏保护后的安全行为',
      checkoutReceiptFooterTitle: '本地化法定收据脚注',
      checkoutRefundLabel: (hours) => `自助极速退款窗口：${hours} 小时`,
      traceTitle: '条规覆盖链路（为什么是这个结果？）',
      traceSubtitle: '每一层只展示被修改或收窄的键，业务代码零硬编码且不暴露内部 rule-id：',
      traceInspectMatrixBtn: '查看全部 17 个配置键矩阵 →',
      traceSdkLabel: '1 行 SDK 调用',
      traceLayerLabels: [
        '1. 全局默认',
        '2. 国家 / 地区',
        '3. 端类型',
        '4. 客群与大促覆盖',
      ],
      traceNoOverride: '本层无额外覆盖',
      workedSteps: [
        {
          stepTitle: '全局默认',
          scopeTag: 'global',
          explanation: '注册全部可用支付轨道、默认 USD 币种以及不可降级的 3DS 风控底线（= 2）。',
        },
        {
          stepTitle: '大区与国家',
          scopeTag: 'country:UK',
          explanation: '英国切换为 GBP、20% 含 VAT 标价，并用交集规则从欧盟白名单剔除 SEPA。',
        },
        {
          stepTitle: '端类型差异',
          scopeTag: 'channel:ios',
          explanation: 'iOS App 自动注入 Face ID 生物识别步骤与 App Store ATT 隐私条款。',
        },
        {
          stepTitle: '客群与大促',
          scopeTag: 'promo / vip',
          explanation: 'VIP 自动享 72 小时极速退款；黑五大促开启免息分期，但无法削弱 3DS 底线。',
        },
      ],
      marketRows: [
        {
          countryCode: 'US',
          market: '美国 US (NA)',
          currencyMinor: 'USD（2 位小数；最低 $0.50）',
          paymentAsync: 'Card + Apple Pay + Google Pay + PayPal',
          taxDisplay: '税前价（结账时按州计算消费税）',
          statutoryFloor: '3DS 底线 = 2 · 服务与隐私条款',
        },
        {
          countryCode: 'UK',
          market: '英国 UK (EU)',
          currencyMinor: 'GBP（2 位小数；最低 £0.30）',
          paymentAsync: 'Card + Apple Pay + PayPal（已减去 SEPA）',
          taxDisplay: '含税价（20% 标准 VAT）',
          statutoryFloor: 'PSD2 3DS ≥ 2 · GDPR + 英国消费者权益法',
        },
        {
          countryCode: 'JP',
          market: '日本 JP (APAC)',
          currencyMinor: 'JPY（零小数：¥29,800）',
          paymentAsync: 'Card + Apple Pay + 便利店 Konbini',
          taxDisplay: '含税总额 税込（10% 消费税）',
          statutoryFloor: 'EMV 3DS 底线 = 3 · 特定商业交易法披露',
        },
        {
          countryCode: 'SG',
          market: '新加坡 SG (APAC)',
          currencyMinor: 'SGD（2 位小数；最低 S$0.50）',
          paymentAsync: 'Card + Apple Pay + Google Pay + PayNow + PayPal',
          taxDisplay: '含税价（9% GST）',
          statutoryFloor: '3DS 底线 = 2 · PDPA 隐私同意书',
        },
        {
          countryCode: 'ID',
          market: '印尼 ID (APAC)',
          currencyMinor: 'IDR（Rp 2.990.000）',
          paymentAsync: 'Card + Google Pay + COD（数字商品剔除 COD）',
          taxDisplay: '11% PPN 增值税',
          statutoryFloor: 'COD 上限 Rp 150 万 · Kominfo PSE 披露',
        },
      ],
    },
    explorer: {
      market: '国家市场',
      channel: '端类型',
      industry: '商品类型',
      userState: '客户等级',
      campaignStage: '活动阶段',
      domain: '负责团队',
      allDomains: '全部 5 个团队',
      scenario: 'PR 演练场景',
      kpiContextLabel: '当前结账上下文',
      kpiLinterLabel: 'CI 门禁校验状态',
      kpiLinterSub: 'Schema、权限与法规底线校验',
      kpiCostLabel: '规则复杂度评分',
      kpiCostBad: '已拦截配置内算价脚本',
      kpiCostOk: '纯声明式配置，健康可读',
      kpiSilentLabel: '结账卡片丢字段风险',
      kpiSilentBad: '缺失价格或币种字段',
      kpiSilentOk: '结账必选字段完整',
      kpiPromoLabel: '可收拢的跨国重复规则 (≥3)',
      kpiPromoSub: (n) => `当前活跃区域例外：${n} 条`,
      pass: '通过',
      fail: '已拦截',
      errShort: '错误',
      warnShort: '警告',
      cellUnit: '个场景',
      keyUnit: '项配置',
      snapshotTitle: '当前上下文下的全部生效规则',
      snapshotSub: '点击左侧任意配置项，右侧查看“全局 → 大区 → 国家 → 端”的覆盖过程及导出给结账服务的 JSON。',
      colKey: '配置键',
      colDomain: '负责团队',
      colStrategy: '合并方式',
      colBlast: '影响面',
      colValue: '最终生效值',
      colScope: '胜出层级',
      guardrailTriggered: '触发护栏',
      ownerLabel: '负责人',
      domainLabel: '团队',
      ttlLabel: '复核日期',
      effectiveLabel: '最终生效值',
      winningScopeLabel: '胜出层级',
      blastRadiusLabel: '影响范围',
      blockedExpansionTitle: '已拦截越权新增支付方式：',
      blockedExpansionBody: (items) => `子市场试图引入父级白名单里没有的通道 [${items}]。`,
      lockedFloorTitle: '安全底线已锁定：',
      subtabProvenance: '逐层覆盖明细',
      subtabContract: '结账服务 DTO',
      subtabOfrep: 'OFREP v1 标志',
      inputLabel: '规则输入',
      resultLabel: '合并结果',
      shadowedTitle: '被覆盖或收窄的上级规则',
      contractIntro: '交付给结账/商品页服务的只读 JSON（已剥离内部 rule-id，按 context_hash 缓存）：',
      ofrepIntro: '该配置键对应的标准 OpenFeature OFREP v1 返回格式：',
    },
    guardrails: {
      presetsLabel: '加载故障 / PR 变更预设：',
      presetLabels: {
        uk_payment_narrowing: '英国塞入虚拟币 + 印尼降 3DS',
        silent_200: '商品卡片漏配价格 (200 静默丢价)',
        shadow_tx: '配置里写打折算价公式 (拦截)',
        cross_domain: '增长活动擅改日本结算币种',
        uk_bnpl_rollout: '英国上线分期 + 收拢退款规则',
        promoted: '收拢三国一致的 24h 退款规则',
        baseline: '健康基线配置',
      },
      editorKey: '目标配置键',
      editorDomain: '修改团队',
      editorScope: '生效范围',
      editorScopePlaceholder: 'US / UK / JP / web',
      editorValue: '拟修改的 JSON 值',
      simulateBtn: '运行 PR 影响面与护栏检查',
      invalidJson: 'JSON 格式有误',
      kpiImpacted: '受影响的结账组合',
      kpiImpactedSub: '5 国家 × 3 商品类型 × 2 端',
      kpiCritical: '涉及资金/风控的单元',
      kpiCriticalSub: (n) => `高影响单元：${n} 个`,
      kpiSilent: '丢价格的异常卡片数',
      kpiSilentBad: '上线前已拦截',
      kpiSilentOk: '零卡片异常',
      kpiGate: 'CI PR 合并门禁',
      kpiGateApproved: '允许合并',
      kpiGateBlocked: (n) => `禁止合并（${n} 项报错）`,
      kpiGateSub: (markets) => `波及市场：${markets}`,
      kpiCostLabel: '最高规则复杂度',
      kpiCostBad: '应写进后端计价服务而非配置',
      kpiCostOk: '规则简洁可控（≤ 20）',
      matrixTitle: '30 个结账场景爆炸半径对比（国家 × 商品类型 × 端）',
      matrixSub: '合并 PR 前看清波及哪些国家与客户端，点击任意格子查看修改前后精确对比。',
      colMarket: '市场',
      colColumns: [
        '零售 · iOS',
        '零售 · Web',
        '数字 · iOS',
        '数字 · Web',
        'B2B · iOS',
        'B2B · Web',
      ],
      statusSilent200: '缺失价格',
      statusUnchanged: '无变化',
      statusDiff: (n, risk) => `${n} 项变化 (${risk})`,
      badgeBlockedExp: '拦截新渠道',
      badgeFloorClamped: '底线钳制',
      detailTitle: '场景变更明细',
      detailNoDiff: '该结账场景下无配置发生变化。',
      colDiffKey: '配置键',
      colDiffRisk: '影响',
      colDiffBefore: '变更前（线上）',
      colDiffAfter: '变更后（PR）',
      colDiffNotes: 'CI 护栏处理记录',
      noteBlockedExp: (items) => `已拦截越权新增：${items}`,
      noteCleanDiff: '合规变更',
      linterTitle: 'CI 护栏诊断报告 (dce lint)',
      linterSub: '自动拦截配置内算价脚本、漏配价格、跨团队越权改配置、缺少负责人/TTL 以及各国税费/3DS 违法变更。',
      remediationLabel: '修复方式：',
      triageLabel: '建议归属 →',
      costTitle: '规则复杂度评分（上限 = 20）',
      costSub: '防止配置文件里塞满嵌套条件与算价逻辑。',
      colRuleId: '规则 ID',
      colDepth: '条件深度',
      colXDom: '跨团队',
      colExpr: '脚本',
      colTotal: '总分',
      promoTitle: '可收拢的跨国重复规则（≥ 3 个国家完全一致）',
      promoSub: '当 3 个以上国家配了完全相同的值（如 24 小时退款），一键升回全局默认以减少重复维护。',
      promoEmpty: '当前没有重复的跨国配置需要收拢。',
      promoMarkets: (n, list) => `已在 ${n} 个市场重复配置：${list}`,
      promoBtn: '收拢到全局默认',
      promoNotice: (key, markets, count) =>
        `已将 "${key}" 从 [${markets}] 收拢到全局默认，并清理了 ${count} 条重复国家规则。`,
    },
    release: {
      presetsLabel: '选择发布提案：',
      presetLabels: {
        uk_bnpl_rollout: '英国上线分期付款（高风险 · 须双人签批）',
        jp_date_low: '日本小票日期格式微调（低风险 · 单人）',
        silent_200: '漏配价格的商品卡片（校验自动拦截）',
      },
      title: '10 态灰度发布、双人独立签批与秒级回滚',
      releaseLabel: '变更单',
      riskLabel: '影响级别：',
      twoPersonLabel: '双人独立签批：',
      yes: '必需',
      no: '单人即可',
      btnValidate: '1. 运行 CI 校验 → Validating',
      btnAgentApprove: '测试 AI 自动审批（必须拦截）',
      btnApproveDomain: '2a. 支付负责人签批',
      btnApproveRegion: '2b. 英国区域负责人签批',
      btnRollout: '3. 开启 10% 灰度放量',
      btnCanaryPass: '4a. 指标正常 → 全量生效',
      btnCanaryFail: '4b. 模拟线上丢价格 → 自动回滚',
      btnRollback: '立即回滚上一版本',
      btnRevise: '退回修改草稿',
      domainApprovalLabel: '支付团队签批：',
      regionalApprovalLabel: '区域负责人签批：',
      pending: '待签批',
      notRequiredLow: '无需（低风险变更）',
      targetSnapshot: '候选版本：',
      activeSnapshot: '线上生效版本：',
      none: '无',
      rollbackMttr: (ms) => `回滚耗时：${ms}ms`,
      auditTitle: '发布与回滚审计流水',
      ofrepTitle: '线上生效配置 → OpenFeature / OFREP v1 导出',
      ofrepSub: '直接输出标准 OFREP JSON 供结账服务 SDK 拉取，无平台锁定。',
      ofrepWebSuffix: 'Web 端',
      notices: {
        rejected: (reason) => `CI 校验未通过，已驳回：${reason}`,
        validatedPass: (state) => `CI 检查通过 → ${state}`,
        lowRiskScheduled: '低风险单人签批完成 → Scheduled（已排期）。',
        awaitingRegional: '团队负责人已签批，还需另一位区域负责人独立签批。',
        twoPersonComplete: '双人独立签批完成（alice.commerce + claire.eu）→ Scheduled。',
        canaryLive: '已对 10% 结账流量灰度放量；正在监测 5xx 与静默丢价格告警。',
        canaryPassed: '灰度指标健康（0 次丢价格）→ 已正式全量生效！',
        canaryBreach: (ms) =>
          `触发灰度熔断（5xx 仅 0.03%，但检测到 17 次结账漏展示价格）→ ${ms}ms 内自动回滚！`,
        manualRollback: (ms) => `已在 ${ms}ms 内回滚到上一个安全版本。`,
        revisedDraft: '已用修复后的规则重新打开为草稿。',
      },
      jpLowTitle: '日本小票日期格式微调（低风险）',
    },
    prGate: {
      openBtn: '复制 PR 门禁配置',
      modalTitle: '把 CI PR 门禁接入你的代码仓库',
      modalSubtitle:
        '把下方 GitHub Actions 工作流放到你的仓库里，即可在合并 PR 前自动拦截漏配价格、跳过 3DS、违法税费展示和跨团队越权改配置。',
      closeBtn: '关闭',
      workflowTitle: '1. GitHub Actions PR 门禁工作流',
      workflowPath: '.github/workflows/dce-lint.yml',
      workflowDesc:
        '对应仓库 examples/github-action/dce-lint.yml。PR 提交配置改动时自动运行 dce lint --strict 与 30 场景爆炸半径检查。',
      copyWorkflowBtn: '复制 Workflow YAML',
      cliTitle: '2. 本地与 CI 命令行检查',
      cliDesc:
        '在已安装依赖的仓库运行 npx dce，或零安装直接运行 npx --package=domain-config-engine@^1.3.0 dce。',
      copyCliBtn: '复制 CLI 命令',
      copiedBtn: '已复制 ✓',
    },
  },
};

export function localizeLayer(layer: ConfigLayer, lang: UiLang): string {
  if (lang === 'en') {
    switch (layer) {
      case 'capability':
        return '1. Feature Switches';
      case 'business_policy':
        return '2. Market & Payment Rules';
      case 'presentation':
        return '3. Checkout UI Fields';
      case 'orchestration':
        return '4. Checkout Steps';
    }
  }
  switch (layer) {
    case 'capability':
      return '1. 功能开关 (Capability)';
    case 'business_policy':
      return '2. 市场与支付规则 (Policy)';
    case 'presentation':
      return '3. 结账 UI 展示 (Presentation)';
    case 'orchestration':
      return '4. 结账流程步骤 (Orchestration)';
  }
}

export function localizeDomain(domain: DomainName, lang: UiLang): string {
  if (lang === 'en') return domain;
  switch (domain) {
    case 'commerce':
      return '交易团队 commerce';
    case 'search':
      return '搜索团队 search';
    case 'growth':
      return '增长团队 growth';
    case 'operations':
      return '合规运营 operations';
    case 'content':
      return '内容本地化 content';
  }
}

export function localizeIndustry(ind: IndustryCode, lang: UiLang): string {
  if (lang === 'en') {
    switch (ind) {
      case 'retail':
        return 'Physical Retail';
      case 'digital_goods':
        return 'Digital Goods';
      case 'b2b':
        return 'B2B Invoice';
    }
  }
  switch (ind) {
    case 'retail':
      return '实物零售 (retail)';
    case 'digital_goods':
      return '数字商品 (digital_goods)';
    case 'b2b':
      return '企业采购 (b2b)';
  }
}

export function localizeUserState(u: UserStateCode, lang: UiLang): string {
  if (lang === 'en') {
    switch (u) {
      case 'anonymous':
        return 'Standard Guest';
      case 'member':
        return 'Signed-In Member';
      case 'vip':
        return 'VIP Tier';
    }
  }
  switch (u) {
    case 'anonymous':
      return '普通访客 (anonymous)';
    case 'member':
      return '注册会员 (member)';
    case 'vip':
      return 'VIP 会员 (vip)';
  }
}

export function localizeBlastRadius(br: BlastRadius, lang: UiLang): string {
  if (lang === 'en') return br;
  switch (br) {
    case 'money':
      return '资金/计价 money';
    case 'entitlement':
      return '权益 entitlement';
    case 'safety':
      return '风控安全 safety';
    case 'privacy':
      return '合规隐私 privacy';
    case 'high_traffic':
      return '核心流量 high_traffic';
    case 'cosmetic':
      return '文案格式 cosmetic';
  }
}

export function localizeRiskTier(risk: RiskTier | 'none', lang: UiLang): string {
  if (lang === 'en') return risk;
  switch (risk) {
    case 'critical':
      return '关键 critical';
    case 'high':
      return '高 high';
    case 'medium':
      return '中 medium';
    case 'low':
      return '低 low';
    case 'none':
      return '无';
  }
}

export function localizeAction(action: MergeAction, lang: UiLang): string {
  if (lang === 'en') return action;
  switch (action) {
    case 'seed':
      return '默认值初始化';
    case 'override':
      return '覆盖 override';
    case 'union':
      return '叠加条款 union';
    case 'intersect':
      return '缩减允许项 intersect';
    case 'locked_clamp':
      return '底线强制锁定 clamp';
    case 'blocked_expansion':
      return '拦截新增渠道';
    case 'unchanged':
      return '保持不变';
  }
}

export function localizeScenarioTitle(id: DemoScenarioId, lang: UiLang): string {
  if (lang === 'en') {
    switch (id) {
      case 'baseline':
        return 'Healthy Production Config';
      case 'uk_payment_narrowing':
        return 'Fault: UK Rogue Crypto + ID 3DS Bypass';
      case 'uk_bnpl_rollout':
        return 'PR: UK BNPL Launch + Refund Merge';
      case 'silent_200':
        return 'Fault: Missing Price on Web Cards';
      case 'shadow_tx':
        return 'Fault: Inline Promo Math in UI Config';
      case 'cross_domain':
        return 'Fault: Growth Overwrites JPY Currency';
    }
  }
  switch (id) {
    case 'baseline':
      return '健康生产基线';
    case 'uk_payment_narrowing':
      return '故障演练：英国塞入虚拟币 + 印尼降 3DS';
    case 'uk_bnpl_rollout':
      return '正常 PR：英国上线分期 + 收拢退款规则';
    case 'silent_200':
      return '故障演练：Web 商品卡片漏配价格';
    case 'shadow_tx':
      return '故障演练：在展示配置里写算价公式';
    case 'cross_domain':
      return '故障演练：增长活动擅改日本结算币种';
  }
}

export function localizeMergeTraceNote(step: MergeTraceStep, lang: UiLang): string {
  if (lang === 'en') return step.note;
  switch (step.action) {
    case 'seed':
      return `按 Schema 默认值初始化（策略：${step.scope_label}）`;
    case 'blocked_expansion':
      return `按父级允许列表交集缩减，并拦截未授权新增项 [${(step.blocked_items ?? []).join(', ')}]`;
    case 'locked_clamp':
      return `试图降低安全底线，已被 locked_floor 强制锁回安全值`;
    case 'intersect':
      return `在 ${step.scope_label} 缩减父级允许列表，移除不适用的选项`;
    case 'union':
      return `在 ${step.scope_label} 追加当地法定合规声明`;
    case 'override':
      return `在 ${step.scope_label} 应用局部覆盖（或提高安全等级）`;
    case 'unchanged':
      return `${step.scope_label} 与上级配置一致，结果不变`;
  }
}

export function localizeShadowReason(sv: ShadowedValue, lang: UiLang): string {
  if (lang === 'en') return sv.reason;
  if (sv.reason.startsWith('Overridden by ')) {
    return `被 ${sv.reason.replace('Overridden by ', '')} 覆盖`;
  }
  if (sv.reason.startsWith('Narrowed at ')) {
    return `在 ${sv.reason.replace('Narrowed at ', '')} 被交集缩减`;
  }
  if (sv.reason.startsWith('Blocked downgrade')) {
    return `降级尝试已被 locked_floor 拦截`;
  }
  if (sv.reason.startsWith('Raised floor')) {
    return `安全底线被当地法规主动提高`;
  }
  return sv.reason;
}

export function localizeLockReason(reason: string, lang: UiLang): string {
  if (lang === 'en') return reason;
  const raiseMatch = reason.match(/Raised locked floor to (\d+) at (.+)/);
  if (raiseMatch) {
    return `在 ${raiseMatch[2]} 将不可降级安全底线主动提升至 ${raiseMatch[1]}`;
  }
  const blockMatch = reason.match(/Blocked downgrade to (\d+) at (.+); locked floor is (\d+)/);
  if (blockMatch) {
    return `已拦截 ${blockMatch[2]} 将安全等级降为 ${blockMatch[1]} 的修改，强制维持底线 = ${blockMatch[3]}`;
  }
  return reason;
}

export function localizeDiagnostic(
  d: LintDiagnostic,
  lang: UiLang,
): { message: string; remediation: string } {
  if (lang === 'en') {
    return { message: d.message, remediation: d.remediation };
  }
  switch (d.code) {
    case 'DCE_STATUTORY_TAX_DISPLAY':
      return {
        message: `违反当地含税展示法规（${d.key}）：日本/英国/新加坡依法必须展示含税总价（如日本税込），不能改为 tax_exclusive。`,
        remediation: `保持 commerce.tax.display_mode 为 "vat_inclusive"。`,
      };
    case 'DCE_RISK_CEILING_EXCEEDED':
      return {
        message: `超过免实名风控上限（${d.rule_id ?? d.key}）：货到付款（COD）额度超过了免 KYC 上限 Rp 3,000,000。`,
        remediation: `将 COD 限额保持在 Rp 3,000,000 以内，或要求强制实名认证（verification_floor >= 3）。`,
      };
    case 'DCE_SHADOW_TRANSACTION':
      return {
        message: `规则 "${d.rule_id ?? d.key}" 试图在配置里直接写打折或算价公式。`,
        remediation: `把算价逻辑从配置中移出，放到结账计价服务或独立插件中。`,
      };
    case 'DCE_EXPLANATION_COST_EXCEEDED':
      return {
        message: `规则 "${d.rule_id ?? d.key}" 复杂度达到 ${d.explanation_cost ?? '>20'}（超过上限 20），配置已经变成隐蔽代码。`,
        remediation: `拆分嵌套条件，或把复杂分支移回业务代码实现。`,
      };
    case 'DCE_EXPLANATION_COST_ELEVATED':
      return {
        message: `规则 "${d.rule_id ?? d.key}" 复杂度偏高（${d.explanation_cost ?? '>12'}）。`,
        remediation: `建议精简条件组合，避免规则之间互相耦合。`,
      };
    case 'DCE_RAW_ATTRIBUTE_LEAK':
      return {
        message: `规则 "${d.rule_id ?? d.key}" 直接读取原始 HTTP 请求头或 IP，绕过了统一上下文解析。`,
        remediation: `在入口统一解析为国家/端上下文，禁止规则里直接读原始请求头。`,
      };
    case 'DCE_SILENT_200_CONTRACT_DROP':
      return {
        message: `结账卡片漏字段风险（${d.key}）：结账开启时却删掉了必选的 price / currency 字段，接口仍返回 200 OK 但用户看不见价格。`,
        remediation: `恢复 price 和 currency 字段，或在展示协议里提供兜底字段。`,
      };
    case 'DCE_SILENT_200_ZERO_SUPPLY':
      return {
        message: `无可用支付方式风险（${d.key}）：缩减后可用支付通道变成空集，用户无法完成付款。`,
        remediation: `确保每个市场至少保留一种可用支付方式。`,
      };
    case 'DCE_SILENT_200_ORCHESTRATION_BYPASS':
      return {
        message: `结账流程顺序错误（${d.key}）：跳过了必需的校验步骤或直接进入了渲染阶段。`,
        remediation: `保留必须的执行顺序：必须在 policy_eval 与 protocol_shape 之后再渲染。`,
      };
    case 'DCE_CROSS_DOMAIN_WRITE':
      return {
        message: `跨团队越权修改："${d.domain}" 团队无权改动由其他团队负责的 "${d.key}"。`,
        remediation: `不要直接改交易团队的币种或风控规则，请只修改本团队名下的活动横幅等配置。`,
      };
    case 'DCE_LOCKED_FLOOR_VIOLATION':
      return {
        message: `安全底线锁拦截：规则 "${d.rule_id ?? d.key}" 试图把 "${d.key}" 降到强制底线以下（如关闭 3DS / KYC）。`,
        remediation: `保持安全等级不低于强制底线，促销或局部实验不得关闭风控验证。`,
      };
    case 'DCE_SHARED_CORE_PROMOTION':
      return {
        message: `配置键 "${d.key}" 在 3 个以上国家配了完全相同的值，可收拢回全局默认。`,
        remediation: `点击右侧“收拢到全局默认”或运行 dce promote --key ${d.key}。`,
      };
    case 'DCE_ZERO_HIT_STALE_RULE':
      return {
        message: `规则 "${d.rule_id ?? d.key}" 近 30 天命中次数为 0，属于过期配置。`,
        remediation: `确认无流量使用后归档清理。`,
      };
    default:
      return { message: d.message, remediation: d.remediation };
  }
}

export function localizeReleaseState(st: ReleaseState, lang: UiLang): string {
  if (lang === 'en') return st;
  switch (st) {
    case 'Draft':
      return 'Draft 草稿';
    case 'Validating':
      return 'Validating 校验中';
    case 'PendingReview':
      return 'PendingReview 待签批';
    case 'Scheduled':
      return 'Scheduled 已排期';
    case 'Canary':
      return 'Canary 灰度中';
    case 'Active':
      return 'Active 已生效';
    case 'Deprecated':
      return 'Deprecated 已弃用';
    case 'Archived':
      return 'Archived 已归档';
    case 'Rejected':
      return 'Rejected 已驳回';
    case 'RolledBack':
      return 'RolledBack 已回滚';
  }
}

export function localizeAuditNote(ev: ReleaseAuditEvent, lang: UiLang): string {
  if (lang === 'en') return ev.note;
  if (ev.note.includes('Seeded initial verified active snapshot')) {
    return '初始化已验证的线上基线配置快照';
  }
  if (ev.note.includes('Author created Draft release')) {
    return '工程师创建 Draft 发布草稿';
  }
  if (ev.note.includes('Agent submitted Draft proposal')) {
    return 'AI Agent 提交 Draft 提案（必须由人类负责人审批）';
  }
  if (ev.note.includes('Entered automated static boundary linter')) {
    return '进入 CI 自动校验与丢价格静默故障检查';
  }
  if (ev.note.startsWith('Lint passed')) {
    return 'CI 检查通过，进入待签批阶段';
  }
  if (ev.note.includes('awaiting second distinct sign-off')) {
    return '已记录首位负责人签批，等待另一位区域负责人独立签批';
  }
  if (ev.note.startsWith('Two-person approval satisfied')) {
    return '双人独立签批完成，发布单已进入 Scheduled 排期';
  }
  if (ev.note.startsWith('Single-owner low-risk approval')) {
    return '低风险单人签批完成，发布单已进入 Scheduled 排期';
  }
  if (ev.note.startsWith('Started canary rollout')) {
    return '已开启 10% 结账流量灰度，持续监测 5xx 与静默丢价指标';
  }
  if (ev.note.startsWith('Canary guardrails passed')) {
    return '灰度护栏全部通过（0 次漏展示价格），已全量切流生效';
  }
  if (ev.note.startsWith('Superseded by')) {
    return `已被新版本 ${ev.note.replace('Superseded by ', '')} 接替并标记为弃用`;
  }
  if (ev.note.includes('Canary guardrail breach') || ev.note.includes('Manual incident rollback')) {
    return '触发灰度熔断或人工回滚指令，已瞬间恢复上一个安全快照';
  }
  if (ev.note.includes('Reopened in Draft')) {
    return '已用修复后的规则重新打开为草稿';
  }
  return ev.note;
}
