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
import type {
  CrossDomainFaultId,
  DemoScenarioId,
  WorkbenchScenarioId,
} from './dataset.ts';

export type UiLang = 'en' | 'zh';

export interface DomainOwnershipRow {
  domainKey: 'trade' | 'marketing' | 'funds' | 'commission';
  badge: string;
  owns: string;
  reads: string;
  forbidden: string;
}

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
    scenarioLabel: string;
    scenarioLabels: Record<WorkbenchScenarioId, string>;
    orderGrossLabel: string;
    faultTitle: string;
    faultSubtitle: string;
    faultButtons: Record<
      CrossDomainFaultId,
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
    pipelineTitle: string;
    pipelineSubtitle: string;
    pipelineBlockedWarn: string;
    pipelineHealthyBadge: string;
    pipelineBlockedBadge: string;
    ownsLabel: string;
    readsLabel: string;
    forbiddenLabel: string;
    domainCards: {
      trade: {
        title: string;
        owns: string;
        reads: string;
        forbidden: string;
      };
      marketing: {
        title: string;
        owns: string;
        reads: string;
        forbidden: string;
      };
      funds: {
        title: string;
        owns: string;
        reads: string;
        forbidden: string;
      };
      commission: {
        title: string;
        owns: string;
        reads: string;
        forbidden: string;
      };
    };
    unitEconTitle: string;
    unitEconHealthy: string;
    unitEconCritical: string;
    unitEconNetCash: string;
    unitEconTax: string;
    unitEconFee: string;
    unitEconPlatformSub: string;
    unitEconCreatorComm: string;
    unitEconMargin: string;
    ownershipTitle: string;
    ownershipSubtitle: string;
    ownershipCols: readonly [string, string, string, string];
    ownershipRows: readonly DomainOwnershipRow[];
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
      double_bleed: string;
      payout_before_settlement: string;
      clawback_unprotected: string;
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
    pageTitle: 'domain-config-engine — 4-Domain Logic Coupling Governance (Trade · Marketing · Funds · Commission)',
    subtitle:
      '4-Domain Coupling Governance · Immutable downstream contracts · CI PR money-leak guardrails · Canary rollbacks',
    githubRepo: 'GitHub Repo',
    darkMode: 'Dark Mode',
    lightMode: 'Light Mode',
    langToggleLabel: '中文 / EN',
    resetDemo: 'Reset Demo',
    navAriaLabel: 'Workbench sections',
    tabs: {
      overview: '1. 4-Domain Coupling Workbench',
      explorer: '2. Config Matrix & PR Diff',
      guardrails: '3. CI Guardrails & Cross-Domain Rules',
      release: '4. Canary & Rollback Audit',
    },
    overview: {
      hookBadge: '4-DOMAIN LOGIC COUPLING WORKBENCH · TRADE · MARKETING · FUNDS · COMMISSION',
      hookLine:
        'Keep Trade, Marketing, Funds & Commission decoupled — pass immutable contracts downstream and block cross-domain money leaks in CI before deploy.',
      hookMeta:
        '5 markets (US/UK/JP/SG/ID) · Integer-cent Unit Economics · Zero runtime deps · GitHub Action PR gate',
      controlsTitle: '1. Runtime Context & Scenario Controls',
      controlsSubtitle:
        'Switch market, channel, scenario, or order gross — the 4-domain pipeline re-evaluates live integer-cent contracts.',
      countryLabel: 'Market',
      channelLabel: 'Channel',
      channelWeb: 'Web',
      channelApp: 'iOS App',
      scenarioLabel: 'Scenario',
      scenarioLabels: {
        standard_order: 'Standard Order',
        holiday_promo_affiliate: 'Holiday Promo + Creator Affiliate',
        cod_high_risk: 'COD High-Risk',
      },
      orderGrossLabel: 'Order Gross',
      faultTitle: '2. Trigger Cross-Domain Coupling Faults',
      faultSubtitle:
        'Inject a real cross-domain leak below to watch the CI PR Gate catch it before deploy:',
      faultButtons: {
        marketing_writes_funds: {
          label: 'Marketing Edits Funds Hold Days',
          tag: 'Domain ACL',
          ruleHint: 'Marketing PR sets funds.settlement.hold_days = 1',
        },
        double_bleed: {
          label: 'Platform 20% Coupon × Gross Commission (Double Bleed)',
          tag: 'Double Bleed',
          ruleHint: 'platform_100 (20%) + commission on gross_pre_promo (15%)',
        },
        payout_before_settlement: {
          label: '14d Refund / COD × T+1 Early Payout',
          tag: 'Bad-Debt Payout',
          ruleHint: 'refund=336h / COD × commission.payout_hold_days=1',
        },
        clawback_and_3ds_bypass: {
          label: 'Disable Refund Clawback + Bypass UK 3DS',
          tag: 'Clawback + 3DS',
          ruleHint: 'clawback_on_refund=false + UK verification_floor=0',
        },
      },
      prAlertBlocked: 'CI PR GATE BLOCKED',
      prAlertInvariantLabel: 'Violated Invariant',
      prAlertBlastLabel: 'Blast Radius',
      prAlertTrafficText: (changed, total, pct, markets) =>
        `${changed} / ${total} matrix cells affected (${pct}% of contexts · Markets: ${markets})`,
      prAlertRevertBtn: 'Revert Safe Config',
      prAlertInspectBtn: 'Inspect in CI Guardrails →',
      pipelineTitle: 'Immutable 4-Domain Pipeline (Trade → Marketing → Funds → Commission)',
      pipelineSubtitle:
        'Each domain reads upstream immutable contracts and is structurally blocked from mutating another domain’s facts.',
      pipelineBlockedWarn:
        'Fault active: showing simulated PR leak & CI guardrail block below (production remains protected).',
      pipelineHealthyBadge: 'ALL 4 DOMAINS DECOUPLED & HEALTHY',
      pipelineBlockedBadge: 'CROSS-DOMAIN COUPLING FAULT DETECTED',
      ownsLabel: 'Owns',
      readsLabel: 'Reads',
      forbiddenLabel: 'Forbidden',
      domainCards: {
        trade: {
          title: '① Trade (交易域)',
          owns: 'Currency, tax mode/rate, fulfillment SM, refund window, COD cap',
          reads: 'RuntimeContext (market · channel · industry)',
          forbidden: 'Promo subsidy split, PSP settlement hold, affiliate payout',
        },
        marketing: {
          title: '② Marketing (营销域)',
          owns: 'Discount %, stacking rules, subsidy split, campaign banner',
          reads: 'TradeQuoteContract (read-only gross & tax basis)',
          forbidden: 'Tax display law, funds.settlement.*, commission formula',
        },
        funds: {
          title: '③ Funds (资金清结算域)',
          owns: 'Payment rails, 3DS/KYC locked_floor, PSP fee, T+N cash hold',
          reads: 'TradeQuoteContract + MarketingPromoContract',
          forbidden: 'Discount stacking, creator commission rates or clawback',
        },
        commission: {
          title: '④ Commission (分佣分账域)',
          owns: 'Base formula, affiliate rate, payout hold, trigger, clawback',
          reads: 'Upstream Trade + Marketing + Funds immutable contracts',
          forbidden: 'Mutating tax basis, promo split, or 3DS security floor',
        },
      },
      unitEconTitle: 'Live Platform Unit Economics (Integer-Cent Waterfall)',
      unitEconHealthy: 'Margin Healthy (≥ 5% & Settlement Safe)',
      unitEconCritical: 'UNIT ECONOMICS AT RISK / COUPLING VIOLATION',
      unitEconNetCash: 'Net Settled Cash',
      unitEconTax: 'Tax Remittance',
      unitEconFee: 'Processing Fee',
      unitEconPlatformSub: 'Platform Promo Subsidy',
      unitEconCreatorComm: 'Creator Commission',
      unitEconMargin: 'Platform Net Margin',
      ownershipTitle: 'Domain Ownership Matrix & 4-Layer Config Waterfall',
      ownershipSubtitle:
        'Clear boundaries stop cross-team overrides from leaking across Trade, Marketing, Funds, and Commission.',
      ownershipCols: ['Domain', 'Owned Facts', 'Read-Only Inputs', 'Forbidden Writes'],
      ownershipRows: [
        {
          domainKey: 'trade',
          badge: '① Trade',
          owns: 'Quote currency, statutory tax mode/bps, fulfillment SM, refund window, COD cap',
          reads: 'Immutable SHA-256 RuntimeContext',
          forbidden: 'Marketing coupon split, Funds T+N hold, Commission payout math',
        },
        {
          domainKey: 'marketing',
          badge: '② Marketing',
          owns: 'Promo discount %, stacking rules, subsidy split (platform/merchant), campaign banner',
          reads: 'TradeQuoteContract (read-only)',
          forbidden: 'Statutory tax law, Funds settlement hold/3DS floor, Commission base formula',
        },
        {
          domainKey: 'funds',
          badge: '③ Funds',
          owns: 'Allowed payment rails, 3DS/KYC locked_floor, PSP fee bps, T+N cash hold',
          reads: 'TradeQuoteContract + MarketingPromoContract',
          forbidden: 'Coupon discounts, creator affiliate rate, refund window duration',
        },
        {
          domainKey: 'commission',
          badge: '④ Commission',
          owns: 'Base formula, affiliate rate bps, payout hold days, payout trigger, refund clawback',
          reads: 'Trade + Marketing + Funds immutable contracts',
          forbidden: 'Rewriting Trade tax/refunds, Marketing subsidy, or Funds verification floor',
        },
      ],
      traceTitle: '4-Layer Config Waterfall (Why did this win?)',
      traceSubtitle:
        'Only overridden or narrowed keys appear per layer (zero internal rule-IDs leaked to services):',
      traceInspectMatrixBtn: 'Inspect All 27 Keys in Config Matrix →',
      traceSdkLabel: '1-Line SDK Call',
      traceLayerLabels: [
        '1. Global Default',
        '2. Country / Region',
        '3. Channel Surface',
        '4. Scenario / Tier',
      ],
      traceNoOverride: 'No overrides at this layer',
      workedSteps: [
        {
          stepTitle: 'Trade Quote',
          scopeTag: 'trade.*',
          explanation: 'Emits immutable TradeQuoteContract with currency, tax basis, and refund window.',
        },
        {
          stepTitle: 'Marketing Promo',
          scopeTag: 'marketing.*',
          explanation: 'Computes discount & platform/merchant subsidy without altering tax law.',
        },
        {
          stepTitle: 'Funds Settlement',
          scopeTag: 'funds.*',
          explanation: 'Enforces restricted_intersect rails, locked_floor 3DS, PSP fee, and T+N hold.',
        },
        {
          stepTitle: 'Commission & Margin',
          scopeTag: 'commission.*',
          explanation: 'Computes creator payout & Unit Economics guarded against double bleed and early payout.',
        },
      ],
      marketRows: [
        {
          countryCode: 'US',
          market: 'US (NA)',
          currencyMinor: 'USD (2 dec; 8.25% tax)',
          paymentAsync: 'Card + Apple Pay + Google Pay + PayPal',
          taxDisplay: 'Tax-exclusive',
          statutoryFloor: '3DS Floor = 2 · T+3 settlement',
        },
        {
          countryCode: 'UK',
          market: 'UK (EU)',
          currencyMinor: 'GBP (2 dec; 20% VAT)',
          paymentAsync: 'Card + Apple Pay + PayPal (SEPA dropped)',
          taxDisplay: 'Tax-inclusive (20% VAT)',
          statutoryFloor: 'PSD2 3DS ≥ 2 · GDPR + UK CRA 2015',
        },
        {
          countryCode: 'JP',
          market: 'JP (APAC)',
          currencyMinor: 'JPY (0-dec; 10% tax)',
          paymentAsync: 'Card + Apple Pay + Konbini',
          taxDisplay: 'Tax-inclusive 税込 (10%)',
          statutoryFloor: 'EMV 3DS Floor = 3 · T+4 Konbini hold',
        },
        {
          countryCode: 'SG',
          market: 'SG (APAC)',
          currencyMinor: 'SGD (2 dec; 9% GST)',
          paymentAsync: 'Card + Apple Pay + Google Pay + PayNow + PayPal',
          taxDisplay: 'Tax-inclusive (9% GST)',
          statutoryFloor: '3DS Floor = 2 · PDPA notice',
        },
        {
          countryCode: 'ID',
          market: 'ID (APAC)',
          currencyMinor: 'IDR (11% PPN)',
          paymentAsync: 'Card + Google Pay + COD (no COD on digital)',
          taxDisplay: 'Tax-exclusive (11% PPN)',
          statutoryFloor: 'COD cap $100 · T+5 hold · delivery_confirmed',
        },
      ],
    },
    explorer: {
      market: 'Country',
      channel: 'Channel',
      industry: 'Product Type',
      userState: 'Customer Tier',
      campaignStage: 'Campaign',
      domain: 'Owning Domain',
      allDomains: 'All Domains',
      scenario: 'PR Scenario',
      kpiContextLabel: 'Active Runtime Context',
      kpiLinterLabel: 'CI Guardrail Check',
      kpiLinterSub: '4-domain ACL, coupling & statutory checks',
      kpiCostLabel: 'Rule Complexity Score',
      kpiCostBad: 'Hidden pricing script blocked',
      kpiCostOk: 'Clean declarative rules',
      kpiSilentLabel: 'Silent 200-OK Risk',
      kpiSilentBad: 'Missing price/currency field',
      kpiSilentOk: 'All contract fields intact',
      kpiPromoLabel: 'Duplicate Country Rules (≥3)',
      kpiPromoSub: (n) => `${n} country/region overrides active`,
      pass: 'PASS',
      fail: 'BLOCKED',
      errShort: 'err',
      warnShort: 'warn',
      cellUnit: 'cell(s)',
      keyUnit: 'key(s)',
      snapshotTitle: 'Resolved 4-Domain & Presentation Rules',
      snapshotSub:
        'Click any rule below to inspect how Global → Region → Country → Channel resolved it and export the clean domain DTO.',
      colKey: 'Config Key',
      colDomain: 'Owning Domain',
      colStrategy: 'Merge Rule',
      colBlast: 'Impact',
      colValue: 'Resolved Value',
      colScope: 'Winner',
      guardrailTriggered: 'Guardrail Fired',
      ownerLabel: 'Owner',
      domainLabel: 'Domain',
      ttlLabel: 'Review Date',
      effectiveLabel: 'Final Resolved Value',
      winningScopeLabel: 'Winning Layer',
      blastRadiusLabel: 'Impact Area',
      blockedExpansionTitle: 'Blocked Unauthorized Payment Rail:',
      blockedExpansionBody: (items) =>
        `Country rule tried adding [${items}] which is missing from parent allowlist.`,
      lockedFloorTitle: 'Safety Floor Enforced:',
      subtabProvenance: 'Override Trace',
      subtabContract: 'Domain Consumer DTO',
      subtabOfrep: 'OFREP v1 Flag',
      inputLabel: 'Rule Input',
      resultLabel: 'Merged Output',
      shadowedTitle: 'Overridden / Narrowed Parent Values',
      contractIntro:
        'Clean JSON delivered to domain services (internal rule IDs stripped; keyed by context_hash):',
      ofrepIntro: 'Standard OpenFeature OFREP v1 response for this config key:',
    },
    guardrails: {
      presetsLabel: 'Load Fault / PR Scenario:',
      presetLabels: {
        double_bleed: 'Double Bleed (20% Platform × Gross Comm)',
        payout_before_settlement: 'Payout Before Settlement (14d/COD × T+1)',
        clawback_unprotected: 'No Clawback + UK 3DS Bypass',
        uk_payment_narrowing: 'UK Rogue Crypto + ID 3DS Bypass',
        silent_200: 'Missing Price Field (Silent 200)',
        shadow_tx: 'Inline Promo Formula (Blocked)',
        cross_domain: 'Marketing Edits Funds Hold / Trade Currency',
        uk_bnpl_rollout: 'UK BNPL Launch + Refund Merge',
        promoted: 'Merge 3-Country Refund Rule',
        baseline: 'Healthy 4-Domain Baseline',
      },
      editorKey: 'Config Key',
      editorDomain: 'Author Domain',
      editorScope: 'Target Scope',
      editorScopePlaceholder: 'US / UK / JP / web',
      editorValue: 'Proposed JSON Value',
      simulateBtn: 'Run PR Diff & Guardrails',
      invalidJson: 'Invalid JSON value',
      kpiImpacted: 'Contexts Changed',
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
      kpiCostBad: 'Move math into domain service',
      kpiCostOk: 'Clean declarative config (≤ 20)',
      matrixTitle: '30-Cell Blast-Radius Diff (Country × Product Type × Channel)',
      matrixSub:
        'See every market affected by a PR before merging. Click any cell for exact Before vs. After values.',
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
      detailNoDiff: 'No config values changed for this context.',
      colDiffKey: 'Config Key',
      colDiffRisk: 'Impact',
      colDiffBefore: 'Before (Production)',
      colDiffAfter: 'After (PR)',
      colDiffNotes: 'CI Guardrail Notes',
      noteBlockedExp: (items) => `Blocked unauthorized addition: ${items}`,
      noteCleanDiff: 'Safe diff',
      linterTitle: 'CI Guardrail & Coupling Diagnostics (dce lint)',
      linterSub:
        'Enforces cross-domain coupling invariants (double bleed, early payout, clawback), domain ACLs, explanation cost <= 20, and statutory tax/3DS floors.',
      remediationLabel: 'Fix:',
      triageLabel: 'Route to →',
      costTitle: 'Rule Complexity Budget (Max = 20)',
      costSub: 'Prevents config files from turning into shadow transaction scripts.',
      colRuleId: 'Rule ID',
      colDepth: 'Depth',
      colXDom: 'X-Dom',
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
      btnApproveDomain: '2a. Trade Owner Sign-Off',
      btnApproveRegion: '2b. UK/EU Lead Sign-Off',
      btnRollout: '3. Start 10% Canary',
      btnCanaryPass: '4a. Metrics Healthy → Promote 100%',
      btnCanaryFail: '4b. Simulate Missing Price → Auto Rollback',
      btnRollback: 'Instant Rollback',
      btnRevise: 'Edit & Reopen Draft',
      domainApprovalLabel: 'Domain Owner Sign-Off:',
      regionalApprovalLabel: 'Regional Lead Sign-Off:',
      pending: 'Pending',
      notRequiredLow: 'Not required (low risk)',
      targetSnapshot: 'Candidate Hash:',
      activeSnapshot: 'Live Production Hash:',
      none: 'none',
      rollbackMttr: (ms) => `Rollback Time: ${ms}ms`,
      auditTitle: 'Release Audit Log',
      ofrepTitle: 'Live Production Snapshot → OpenFeature / OFREP v1',
      ofrepSub: 'Standard OFREP JSON consumed by domain SDKs with zero vendor lock-in.',
      ofrepWebSuffix: 'Web',
      notices: {
        rejected: (reason) => `Blocked by CI checks: ${reason}`,
        validatedPass: (state) => `CI checks passed → ${state}`,
        lowRiskScheduled: 'Low-risk single sign-off complete → Scheduled.',
        awaitingRegional: 'Domain owner approved. Waiting for a second distinct regional lead.',
        twoPersonComplete: '2-person sign-off complete (alice.trade + claire.eu) → Scheduled.',
        canaryLive: 'Canary live on 10% of order traffic; watching 5xx and missing-price alerts.',
        canaryPassed: 'Canary healthy (0 silent price drops) → Promoted to Active!',
        canaryBreach: (ms) =>
          `Canary Alert (17 orders missing price despite 0.03% 5xx) → Auto-rolled back in ${ms}ms!`,
        manualRollback: (ms) => `Restored previous safe production snapshot in ${ms}ms.`,
        revisedDraft: 'Reopened in Draft with fixed rules.',
      },
      jpLowTitle: 'JP Receipt Date Format Tweak (Low Risk)',
    },
    prGate: {
      openBtn: 'CI PR Gate Snippet',
      modalTitle: 'Add CI PR Guardrails to Your Repo',
      modalSubtitle:
        'Drop this GitHub Actions workflow into your repository to block cross-domain writes, double-bleed promos, early payouts, 3DS bypasses, and missing prices before merge.',
      closeBtn: 'Close',
      workflowTitle: '1. GitHub Actions Workflow',
      workflowPath: '.github/workflows/dce-lint.yml',
      workflowDesc:
        'Copy from examples/github-action/dce-lint.yml. Runs dce lint --strict and 30-cell blast-radius diff on every pull request.',
      copyWorkflowBtn: 'Copy Workflow YAML',
      cliTitle: '2. Local / CI CLI Commands',
      cliDesc:
        'Run via npx dce (when installed) or zero-install npx --package=domain-config-engine@^2.0.0 dce.',
      copyCliBtn: 'Copy CLI Commands',
      copiedBtn: 'Copied ✓',
    },
  },
  zh: {
    pageTitle: 'domain-config-engine — 四域逻辑耦合治理工作台（交易 · 营销 · 资金清结算 · 分佣分账）',
    subtitle: '四域逻辑耦合治理 · 下游不可变契约 · CI PR 资损门禁 · 灰度与秒级回滚',
    githubRepo: 'GitHub 仓库',
    darkMode: '深色模式',
    lightMode: '浅色模式',
    langToggleLabel: '中文 / EN',
    resetDemo: '重置演示',
    navAriaLabel: '工作台页签导航',
    tabs: {
      overview: '1. 四域耦合治理演练台',
      explorer: '2. 配置矩阵与覆盖明细',
      guardrails: '3. CI 护栏与跨域规则',
      release: '4. 灰度发布与回滚审计',
    },
    overview: {
      hookBadge: '四域逻辑耦合治理工作台 · 交易 TRADE · 营销 MARKETING · 资金 FUNDS · 分佣 COMMISSION',
      hookLine:
        '让交易、营销、资金清结算与分佣分账各守边界 — 下游只消费不可变契约，并在上线前用 CI 门禁拦住跨域资损。',
      hookMeta: '覆盖 5 大市场 (US/UK/JP/SG/ID) · 整数分 Unit Economics · 零运行时依赖 · GitHub Action PR 门禁',
      controlsTitle: '1. 切换市场、端、业务场景与订单金额',
      controlsSubtitle: '切换任意参数，右侧四域流水线按整数分实时重算不可变契约与净毛利。',
      countryLabel: '国家 / 市场',
      channelLabel: '端类型',
      channelWeb: 'Web 网页',
      channelApp: 'iOS App',
      scenarioLabel: '业务场景',
      scenarioLabels: {
        standard_order: '标准订单',
        holiday_promo_affiliate: '大促满减 + 达人分佣',
        cod_high_risk: 'COD 高风险履约',
      },
      orderGrossLabel: '订单原价',
      faultTitle: '2. 故意制造跨域耦合事故',
      faultSubtitle: '点击下方真实跨域资损 PR，看 CI 门禁如何在上线前直接拦住：',
      faultButtons: {
        marketing_writes_funds: {
          label: '营销越权改资金账期',
          tag: '域写权限 ACL',
          ruleHint: 'Marketing PR 试图修改 funds.settlement.hold_days = 1',
        },
        double_bleed: {
          label: '平台全贴20%券 × 折前分佣（双重出血）',
          tag: '双重出血',
          ruleHint: 'platform_100 (20%券) × gross_pre_promo (15%折前分佣)',
        },
        payout_before_settlement: {
          label: '14天退款/COD × 分佣T+1提前打款（坏账打款）',
          tag: '坏账打款',
          ruleHint: '14天退款/COD × commission.payout_hold_days = 1',
        },
        clawback_and_3ds_bypass: {
          label: '关闭退款追回 + 绕过英国 3DS 底线',
          tag: '追回 + 3DS',
          ruleHint: 'clawback_on_refund=false + UK verification_floor=0',
        },
      },
      prAlertBlocked: 'CI PR 门禁已拦截',
      prAlertInvariantLabel: '违反的不变量',
      prAlertBlastLabel: '波及范围',
      prAlertTrafficText: (changed, total, pct, markets) =>
        `波及 ${changed} / ${total} 个矩阵单元（影响约 ${pct}% 场景组合 · 市场：${markets}）`,
      prAlertRevertBtn: '一键恢复安全配置',
      prAlertInspectBtn: '去 CI 护栏矩阵查看详情 →',
      pipelineTitle: '四域不可变契约流水线（交易 → 营销 → 资金 → 分佣）',
      pipelineSubtitle:
        '下游域只读消费上游不可变契约，结构上禁止越权篡改其他域的业务事实。',
      pipelineBlockedWarn:
        '已注入故障 PR：下方模拟该 PR 引发的跨域数值异常与 CI 拦截态（线上生产配置仍受护栏保护）。',
      pipelineHealthyBadge: '四域边界清晰 · 全部耦合不变量健康',
      pipelineBlockedBadge: '检测到跨域耦合事故 · CI PR 门禁已拦截',
      ownsLabel: '归属事实',
      readsLabel: '只读输入',
      forbiddenLabel: '禁止写入',
      domainCards: {
        trade: {
          title: '① 交易域 Trade',
          owns: '币种、含税/税前口径与税率、履约状态机、退款窗口、COD 上限',
          reads: '统一 RuntimeContext（市场 · 端 · 商品类型）',
          forbidden: '优惠券出资比例、PSP 清算账期、达人分佣基数',
        },
        marketing: {
          title: '② 营销域 Marketing',
          owns: '折扣比例、叠加规则、补贴分摊（平台/商家）、活动横幅',
          reads: 'TradeQuoteContract（只读商品原价与计税基数）',
          forbidden: '税法展示口径、funds.settlement.*、分佣计算公式',
        },
        funds: {
          title: '③ 资金清结算域 Funds',
          owns: '支付通道白名单、3DS/KYC 底线锁、通道费率、T+N 资金账期',
          reads: 'TradeQuoteContract + MarketingPromoContract',
          forbidden: '满减叠加规则、达人分佣比例与追回策略',
        },
        commission: {
          title: '④ 分佣分账域 Commission',
          owns: '分佣基数口径、达人费率、打款账期、触发节点、退款追回开关',
          reads: '上游 Trade + Marketing + Funds 不可变契约',
          forbidden: '篡改税费基数、营销出资分摊或 3DS 安全底线',
        },
      },
      unitEconTitle: '平台实时单笔经济账（整数分瀑布流）',
      unitEconHealthy: '净毛利健康（≥ 5% 且清结算安全）',
      unitEconCritical: '单笔经济账失血 / 违反跨域耦合不变量',
      unitEconNetCash: '净入账现金',
      unitEconTax: '代缴税费',
      unitEconFee: '通道手续费',
      unitEconPlatformSub: '平台补贴成本',
      unitEconCreatorComm: '达人分佣支出',
      unitEconMargin: '平台净毛利',
      ownershipTitle: '四域职责边界矩阵与四层配置覆盖链路',
      ownershipSubtitle:
        '通过强类型归属与只读契约传递，杜绝一个团队的促销或实验配置把另一个团队的账本改坏。',
      ownershipCols: ['业务域', '归属事实 (Owns)', '只读输入 (Reads)', '禁止写入 (Forbidden)'],
      ownershipRows: [
        {
          domainKey: 'trade',
          badge: '① 交易 Trade',
          owns: '报价币种、法定税费口径/税率、履约状态机、退款窗口、COD 上限',
          reads: '不可变 SHA-256 RuntimeContext',
          forbidden: '营销补贴分摊、资金 T+N 账期、分佣打款口径',
        },
        {
          domainKey: 'marketing',
          badge: '② 营销 Marketing',
          owns: '折扣比例、券叠加开关、补贴分摊（平台/商家）、活动横幅',
          reads: 'TradeQuoteContract（只读）',
          forbidden: '法定含税展示口径、资金账期/3DS 底线、分佣基数公式',
        },
        {
          domainKey: 'funds',
          badge: '③ 资金 Funds',
          owns: '可用支付方式交集、3DS/KYC 底线锁、通道费率、T+N 资金账期',
          reads: 'TradeQuoteContract + MarketingPromoContract',
          forbidden: '优惠券折扣力度、达人分佣比例、退款审批时长',
        },
        {
          domainKey: 'commission',
          badge: '④ 分佣 Commission',
          owns: '分佣基数公式、达人费率、打款账期、触发事件、退款追回开关',
          reads: 'Trade + Marketing + Funds 不可变契约',
          forbidden: '修改交易税费/退款窗、营销补贴或资金风控底线',
        },
      ],
      traceTitle: '四层配置覆盖链路（为什么是这个结果？）',
      traceSubtitle: '每层只展示被修改或收窄的键，下游业务代码零节点 ID 泄漏：',
      traceInspectMatrixBtn: '查看全部 27 个配置键矩阵 →',
      traceSdkLabel: '1 行 SDK 调用',
      traceLayerLabels: [
        '1. 全局默认',
        '2. 国家 / 地区',
        '3. 端类型',
        '4. 场景 / 客群覆盖',
      ],
      traceNoOverride: '本层无额外覆盖',
      workedSteps: [
        {
          stepTitle: '交易报价',
          scopeTag: 'trade.*',
          explanation: '输出不可变 TradeQuoteContract，锁定币种、计税基数与退款窗口。',
        },
        {
          stepTitle: '营销优惠',
          scopeTag: 'marketing.*',
          explanation: '在不改变税法口径的前提下计算折扣与平台/商家补贴分摊。',
        },
        {
          stepTitle: '资金清结算',
          scopeTag: 'funds.*',
          explanation: '执行支付白名单交集、3DS 底线锁、通道费率与 T+N 资金账期。',
        },
        {
          stepTitle: '分佣与净毛利',
          scopeTag: 'commission.*',
          explanation: '计算达人分佣与净毛利，并在 CI 拦截双重出血与提前打款。',
        },
      ],
      marketRows: [
        {
          countryCode: 'US',
          market: '美国 US (NA)',
          currencyMinor: 'USD（2 位小数；8.25% 税）',
          paymentAsync: 'Card + Apple Pay + Google Pay + PayPal',
          taxDisplay: '税前价',
          statutoryFloor: '3DS 底线 = 2 · T+3 清算',
        },
        {
          countryCode: 'UK',
          market: '英国 UK (EU)',
          currencyMinor: 'GBP（2 位小数；20% VAT）',
          paymentAsync: 'Card + Apple Pay + PayPal（减去 SEPA）',
          taxDisplay: '含税价（20% VAT）',
          statutoryFloor: 'PSD2 3DS ≥ 2 · GDPR + UK CRA 2015',
        },
        {
          countryCode: 'JP',
          market: '日本 JP (APAC)',
          currencyMinor: 'JPY（零小数；10% 消费税）',
          paymentAsync: 'Card + Apple Pay + Konbini',
          taxDisplay: '含税总额 税込（10%）',
          statutoryFloor: 'EMV 3DS 底线 = 3 · Konbini T+4',
        },
        {
          countryCode: 'SG',
          market: '新加坡 SG (APAC)',
          currencyMinor: 'SGD（2 位小数；9% GST）',
          paymentAsync: 'Card + Apple Pay + Google Pay + PayNow + PayPal',
          taxDisplay: '含税价（9% GST）',
          statutoryFloor: '3DS 底线 = 2 · PDPA 披露',
        },
        {
          countryCode: 'ID',
          market: '印尼 ID (APAC)',
          currencyMinor: 'IDR（11% PPN）',
          paymentAsync: 'Card + Google Pay + COD（数字商品剔除 COD）',
          taxDisplay: '税前价（11% PPN）',
          statutoryFloor: 'COD 上限 $100 · T+5 · 签收后分佣',
        },
      ],
    },
    explorer: {
      market: '国家市场',
      channel: '端类型',
      industry: '商品类型',
      userState: '客户等级',
      campaignStage: '活动阶段',
      domain: '负责业务域',
      allDomains: '全部业务域',
      scenario: 'PR 演练场景',
      kpiContextLabel: '当前运行时上下文',
      kpiLinterLabel: 'CI 门禁校验状态',
      kpiLinterSub: '域 ACL、耦合不变量与法规校验',
      kpiCostLabel: '规则复杂度评分',
      kpiCostBad: '已拦截配置内算价脚本',
      kpiCostOk: '纯声明式配置，健康可读',
      kpiSilentLabel: '200 静默故障风险',
      kpiSilentBad: '缺失价格或币种字段',
      kpiSilentOk: '契约必选字段完整',
      kpiPromoLabel: '可收拢的跨国重复规则 (≥3)',
      kpiPromoSub: (n) => `当前活跃区域例外：${n} 条`,
      pass: '通过',
      fail: '已拦截',
      errShort: '错误',
      warnShort: '警告',
      cellUnit: '个场景',
      keyUnit: '项配置',
      snapshotTitle: '当前上下文下的全部生效规则',
      snapshotSub: '点击左侧任意配置项，右侧查看“全局 → 大区 → 国家 → 端”的覆盖过程及导出给业务域的只读 JSON。',
      colKey: '配置键',
      colDomain: '归属域',
      colStrategy: '合并方式',
      colBlast: '影响面',
      colValue: '最终生效值',
      colScope: '胜出层级',
      guardrailTriggered: '触发护栏',
      ownerLabel: '负责人',
      domainLabel: '业务域',
      ttlLabel: '复核日期',
      effectiveLabel: '最终生效值',
      winningScopeLabel: '胜出层级',
      blastRadiusLabel: '影响范围',
      blockedExpansionTitle: '已拦截越权新增支付方式：',
      blockedExpansionBody: (items) => `子市场试图引入父级白名单里没有的通道 [${items}]。`,
      lockedFloorTitle: '安全底线已锁定：',
      subtabProvenance: '逐层覆盖明细',
      subtabContract: '业务域消费 DTO',
      subtabOfrep: 'OFREP v1 标志',
      inputLabel: '规则输入',
      resultLabel: '合并结果',
      shadowedTitle: '被覆盖或收窄的上级规则',
      contractIntro: '交付给下游业务域的只读 JSON（已剥离内部 rule-id，按 context_hash 缓存）：',
      ofrepIntro: '该配置键对应的标准 OpenFeature OFREP v1 返回格式：',
    },
    guardrails: {
      presetsLabel: '加载故障 / PR 变更预设：',
      presetLabels: {
        double_bleed: '双重出血 (平台全贴20%券 × 折前分佣)',
        payout_before_settlement: '坏账打款 (14天退款/COD × T+1分佣)',
        clawback_unprotected: '关闭退款追回 + 英国 3DS 绕过',
        uk_payment_narrowing: '英国塞入虚拟币 + 印尼降 3DS',
        silent_200: '商品卡片漏配价格 (200 静默丢价)',
        shadow_tx: '配置里写打折算价公式 (拦截)',
        cross_domain: '营销越权改资金账期/交易币种',
        uk_bnpl_rollout: '英国上线分期 + 收拢退款规则',
        promoted: '收拢三国一致的 24h 退款规则',
        baseline: '健康四域基线配置',
      },
      editorKey: '目标配置键',
      editorDomain: '修改团队 (域)',
      editorScope: '生效范围',
      editorScopePlaceholder: 'US / UK / JP / web',
      editorValue: '拟修改的 JSON 值',
      simulateBtn: '运行 PR 影响面与护栏检查',
      invalidJson: 'JSON 格式有误',
      kpiImpacted: '受影响的上下文组合',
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
      matrixTitle: '30 个场景爆炸半径对比（国家 × 商品类型 × 端）',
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
      detailNoDiff: '该场景下无配置发生变化。',
      colDiffKey: '配置键',
      colDiffRisk: '影响',
      colDiffBefore: '变更前（线上）',
      colDiffAfter: '变更后（PR）',
      colDiffNotes: 'CI 护栏处理记录',
      noteBlockedExp: (items) => `已拦截越权新增：${items}`,
      noteCleanDiff: '合规变更',
      linterTitle: 'CI 护栏与跨域耦合诊断报告 (dce lint)',
      linterSub: '自动拦截双重出血、提前打款、关闭退款追回、越权改配置、影子算价脚本与法规底线违规。',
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
      btnApproveDomain: '2a. 交易域负责人签批',
      btnApproveRegion: '2b. 英国区域负责人签批',
      btnRollout: '3. 开启 10% 灰度放量',
      btnCanaryPass: '4a. 指标正常 → 全量生效',
      btnCanaryFail: '4b. 模拟线上丢价格 → 自动回滚',
      btnRollback: '立即回滚上一版本',
      btnRevise: '退回修改草稿',
      domainApprovalLabel: '域负责人签批：',
      regionalApprovalLabel: '区域负责人签批：',
      pending: '待签批',
      notRequiredLow: '无需（低风险变更）',
      targetSnapshot: '候选版本：',
      activeSnapshot: '线上生效版本：',
      none: '无',
      rollbackMttr: (ms) => `回滚耗时：${ms}ms`,
      auditTitle: '发布与回滚审计流水',
      ofrepTitle: '线上生效配置 → OpenFeature / OFREP v1 导出',
      ofrepSub: '直接输出标准 OFREP JSON 供各域 SDK 拉取，无平台锁定。',
      ofrepWebSuffix: 'Web 端',
      notices: {
        rejected: (reason) => `CI 校验未通过，已驳回：${reason}`,
        validatedPass: (state) => `CI 检查通过 → ${state}`,
        lowRiskScheduled: '低风险单人签批完成 → Scheduled（已排期）。',
        awaitingRegional: '域负责人已签批，还需另一位区域负责人独立签批。',
        twoPersonComplete: '双人独立签批完成（alice.trade + claire.eu）→ Scheduled。',
        canaryLive: '已对 10% 订单流量灰度放量；正在监测 5xx 与静默丢价格告警。',
        canaryPassed: '灰度指标健康（0 次丢价格）→ 已正式全量生效！',
        canaryBreach: (ms) =>
          `触发灰度熔断（5xx 仅 0.03%，但检测到 17 笔订单漏展示价格）→ ${ms}ms 内自动回滚！`,
        manualRollback: (ms) => `已在 ${ms}ms 内回滚到上一个安全版本。`,
        revisedDraft: '已用修复后的规则重新打开为草稿。',
      },
      jpLowTitle: '日本小票日期格式微调（低风险）',
    },
    prGate: {
      openBtn: '复制 PR 门禁配置',
      modalTitle: '把 CI PR 门禁接入你的代码仓库',
      modalSubtitle:
        '把下方 GitHub Actions 工作流放到你的仓库里，即可在合并 PR 前自动拦截跨域越权写入、双重出血优惠、提前分佣打款、跳过 3DS 与漏配价格。',
      closeBtn: '关闭',
      workflowTitle: '1. GitHub Actions PR 门禁工作流',
      workflowPath: '.github/workflows/dce-lint.yml',
      workflowDesc:
        '对应仓库 examples/github-action/dce-lint.yml。PR 提交配置改动时自动运行 dce lint --strict 与 30 场景爆炸半径检查。',
      copyWorkflowBtn: '复制 Workflow YAML',
      cliTitle: '2. 本地与 CI 命令行检查',
      cliDesc:
        '在已安装依赖的仓库运行 npx dce，或零安装直接运行 npx --package=domain-config-engine@^2.0.0 dce。',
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
        return '2. Domain Business Policies';
      case 'presentation':
        return '3. Storefront UI Contract';
      case 'orchestration':
        return '4. 4-Domain Pipeline Stages';
    }
  }
  switch (layer) {
    case 'capability':
      return '1. 功能开关 (Capability)';
    case 'business_policy':
      return '2. 业务域策略 (Policy)';
    case 'presentation':
      return '3. 展示层契约 (Presentation)';
    case 'orchestration':
      return '4. 四域编排顺序 (Orchestration)';
  }
}

export function localizeDomain(domain: DomainName, lang: UiLang): string {
  if (lang === 'en') return domain;
  switch (domain) {
    case 'trade':
      return '交易域 trade';
    case 'marketing':
      return '营销域 marketing';
    case 'funds':
      return '资金清结算 funds';
    case 'commission':
      return '分佣分账 commission';
    case 'operations':
      return '合规编排 operations';
    case 'content':
      return '内容本地化 content';
    case 'commerce':
      return '交易域 commerce';
    case 'search':
      return '搜索域 search';
    case 'growth':
      return '增长域 growth';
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
        return 'Healthy 4-Domain Baseline';
      case 'double_bleed':
        return 'Fault: Double Bleed (Platform 20% × Gross Comm)';
      case 'payout_before_settlement':
        return 'Fault: Payout Before Settlement (14d/COD × T+1)';
      case 'clawback_unprotected':
        return 'Fault: No Refund Clawback + UK 3DS Bypass';
      case 'uk_payment_narrowing':
        return 'Fault: UK Rogue Crypto + ID 3DS Bypass';
      case 'uk_bnpl_rollout':
        return 'PR: UK BNPL Launch + Refund Merge';
      case 'silent_200':
        return 'Fault: Missing Price on Web Cards';
      case 'shadow_tx':
        return 'Fault: Inline Promo Math in UI Config';
      case 'cross_domain':
        return 'Fault: Marketing Edits Funds Hold & Trade Currency';
    }
  }
  switch (id) {
    case 'baseline':
      return '健康四域基线配置';
    case 'double_bleed':
      return '故障演练：平台全贴20%券 × 折前分佣（双重出血）';
    case 'payout_before_settlement':
      return '故障演练：14天退款/COD × T+1 提前打款';
    case 'clawback_unprotected':
      return '故障演练：关闭退款追回 + 英国 3DS 绕过';
    case 'uk_payment_narrowing':
      return '故障演练：英国塞入虚拟币 + 印尼降 3DS';
    case 'uk_bnpl_rollout':
      return '正常 PR：英国上线分期 + 收拢退款规则';
    case 'silent_200':
      return '故障演练：Web 商品卡片漏配价格';
    case 'shadow_tx':
      return '故障演练：在展示配置里写算价公式';
    case 'cross_domain':
      return '故障演练：营销越权改资金账期与日本币种';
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
    case 'DCE_MARGIN_DOUBLE_BLEED':
      return {
        message: `跨域双重出血（${d.key}）：营销域使用平台全额补贴优惠券（platform_100，折扣 ≥ 15%），同时分佣域按折前原价（gross_pre_promo）计提达人分佣，导致平台净毛利被双向挤压。`,
        remediation: `将 commission.base_formula 改为 "net_after_promo_and_tax"，或调整补贴分摊为 merchant_50_50 / merchant_100，确保净毛利 ≥ 5%。`,
      };
    case 'DCE_PAYOUT_BEFORE_SETTLEMENT':
      return {
        message: `坏账提前打款风险（${d.key}）：分佣打款账期早于资金清算账期/退款窗口，或在开启货到付款（COD）时仍允许下单即结算分佣（order_placed）。`,
        remediation: `确保 commission.payout_hold_days ≥ max(funds.settlement.hold_days, ceil(退款小时/24))，且支持 COD 时必须使用 "delivery_confirmed"。`,
      };
    case 'DCE_CLAWBACK_RISK_UNPROTECTED':
      return {
        message: `退款追回与风控失守（${d.key}）：开启自助退款窗口却关闭了分佣退款追回（clawback_on_refund=false），或高额 COD（>$150）未满足 KYC 底线（≥2）。`,
        remediation: `开启 commission.clawback_on_refund = true，并将免强实名 COD 上限控制在 $150 以内（或保持 verification_floor ≥ 2）。`,
      };
    case 'DCE_STATUTORY_TAX_DISPLAY':
      return {
        message: `违反当地含税展示法规（${d.key}）：日本/英国/新加坡依法必须展示含税总价（如日本税込），不能改为 tax_exclusive。`,
        remediation: `保持 ${d.key} 为 "tax_inclusive"。`,
      };
    case 'DCE_RISK_CEILING_EXCEEDED':
      return {
        message: `超过免实名风控上限（${d.rule_id ?? d.key}）：货到付款（COD）额度超过了安全上限。`,
        remediation: `将 COD 限额保持在安全上限以内，或要求强制实名认证（verification_floor >= 3）。`,
      };
    case 'DCE_SHADOW_TRANSACTION':
      return {
        message: `规则 "${d.rule_id ?? d.key}" 试图在配置里直接写打折或算价公式。`,
        remediation: `把算价逻辑从配置中移出，放到交易/营销域服务或独立插件中。`,
      };
    case 'DCE_EXPLANATION_COST_EXCEEDED':
      return {
        message: `规则 "${d.rule_id ?? d.key}" 复杂度达到 ${d.explanation_cost ?? '>20'}（超过上限 20），配置已经变成隐蔽代码。`,
        remediation: `拆分嵌套条件，或把复杂分支移回业务域模型实现。`,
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
        message: `四域编排顺序错误（${d.key}）：跳过了必需的域校验步骤或直接进入了渲染阶段。`,
        remediation: `保留必须的执行顺序：必须在交易、营销、资金与分佣阶段之后再渲染。`,
      };
    case 'DCE_CROSS_DOMAIN_WRITE':
      return {
        message: `跨域越权修改："${d.domain}" 域无权改动由其他域负责的 "${d.key}"。`,
        remediation: `不要直接修改其他域的规则（如资金账期或交易币种），请只发布本域的只读上下文或策略。`,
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
    return '已开启 10% 订单流量灰度，持续监测 5xx 与静默丢价指标';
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
