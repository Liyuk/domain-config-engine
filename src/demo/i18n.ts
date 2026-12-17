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
import type { DemoScenarioId } from './dataset.ts';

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
    heroEyebrow: string;
    heroTitle: string;
    heroLead: string;
    jumpDiagram: string;
    jumpWorked: string;
    jumpCases: string;
    diagramTitle: string;
    diagramSubtitle: string;
    diagramParts: {
      scopeTitle: string;
      scopeItems: readonly string[];
      layersTitle: string;
      layersItems: readonly string[];
      mergeTitle: string;
      mergeItems: readonly string[];
      outputTitle: string;
      outputItems: readonly string[];
    };
    mergeMatrixTitle: string;
    mergeRows: readonly {
      strategy: string;
      rule: string;
      solves: string;
    }[];
    workedTitle: string;
    workedQuestion: string;
    workedSubtitle: string;
    workedShowAll: string;
    workedOpenInResolver: string;
    workedDtoLabel: string;
    workedNoIfElse: string;
    workedChannelLabel: string;
    workedSteps: readonly {
      stepTitle: string;
      scopeTag: string;
      explanation: string;
    }[];
    casesTitle: string;
    casesSubtitle: string;
    pitfallLabel: string;
    engineFixLabel: string;
    sourcesLabel: string;
    loadCaseBtn: string;
    marketMatrixTitle: string;
    marketMatrixSubtitle: string;
    marketMatrixHeaders: readonly string[];
    marketQuickLoad: string;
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
    pageTitle: 'domain-config-engine — MECE 4-Tab Data Model, Cases & Provenance Explorer',
    subtitle:
      '4-Layer Isolated Config · Real-World Market Cases · Shadow-Tx Guardrails · 10-State Governance',
    githubRepo: 'GitHub Repo',
    darkMode: 'Dark Mode',
    lightMode: 'Light Mode',
    langToggleLabel: '中文 / EN',
    resetDemo: 'Reset Demo',
    navAriaLabel: 'Explorer sections',
    tabs: {
      overview: '1. Data Model & Real Cases',
      explorer: '2. Resolution & Provenance',
      guardrails: '3. Guardrails & Blast-Radius',
      release: '4. 10-State Rollout & OFREP',
    },
    overview: {
      heroEyebrow: '30-SECOND ONBOARDING · MECE ARCHITECTURE',
      heroTitle: 'Separate What Rails Exist, What Law Requires, What UI Shows, and When It Ships',
      heroLead:
        'Flat feature flags fail when country, channel, tax, payment rails, and UI toggles share one untyped JSON bucket. domain-config-engine resolves a 3-axis matrix once into immutable DTOs with cell-level provenance.',
      jumpDiagram: '4-Part Data Model',
      jumpWorked: '30s Worked Trace',
      jumpCases: '3 Industry Cases',
      diagramTitle: 'Visual 4-Part Data Model',
      diagramSubtitle:
        'Every config lookup evaluates (Scope Hierarchy × 4 Isolated Layers × 4 Merge Strategies) → Immutable Cell + Provenance + DTO.',
      diagramParts: {
        scopeTitle: '1. Scope Hierarchy',
        scopeItems: [
          'global (Store Default)',
          '→ region (na / eu / apac)',
          '→ country (US / UK / JP / ID / SG)',
          '→ channel (app / web) + facets',
        ],
        layersTitle: '2. Four Isolated Layers',
        layersItems: [
          '[L1] Capability (boolean enablement)',
          '[L2] Business Policy (tax, rails, floors)',
          '[L3] Presentation (UI fields, formats)',
          '[L4] Orchestration (bounded stage DAG)',
        ],
        mergeTitle: '3. Four Merge Strategies',
        mergeItems: [
          'override — child replaces parent',
          'additive_union — parent ∪ child',
          'restricted_intersect — parent ∩ child',
          'locked_floor — non-waivable min/max',
        ],
        outputTitle: '4. Consumer Outputs',
        outputItems: [
          'Resolved Cell + SHA-256 context_hash',
          'Full Provenance Waterfall (audit trace)',
          'Domain Consumer DTO (no rule IDs)',
          'OpenFeature / OFREP v1 bundle',
        ],
      },
      mergeMatrixTitle: 'How the 4 Merge Strategies Prevent Production Bugs',
      mergeRows: [
        {
          strategy: 'override',
          rule: 'child ?? parent (most specific wins)',
          solves: 'Currency (USD → GBP → JPY), tax display mode, Shopify market metafields.',
        },
        {
          strategy: 'additive_union',
          rule: 'parent ∪ child (append only)',
          solves: 'Cumulative legal disclosures (GDPR + UK CRA 2015 + App ATT), Shopify Catalogs.',
        },
        {
          strategy: 'restricted_intersect',
          rule: 'parent ∩ child (narrow only, block expansion)',
          solves: 'Fixes Shopify child-cannot-subtract gap: UK drops SEPA; blocks rogue crypto_voucher.',
        },
        {
          strategy: 'locked_floor',
          rule: 'max(child, statutoryFloor)',
          solves: 'Prevents flash-sale flags from lowering 3DS/KYC floor below 2; JP raises floor to 3.',
        },
      ],
      workedTitle: '30-Second Worked Example (Live Engine Trace)',
      workedQuestion:
        'Why does UK checkout hide SEPA and COD without a single country if-else in checkout code?',
      workedSubtitle:
        'Click any step below to trace how commerce.payment.allowed_methods narrows deterministically from 7 global rails down to UK checkout.',
      workedShowAll: 'Show All 4 Steps',
      workedOpenInResolver: 'Open Live in Tab 2 Resolver →',
      workedDtoLabel: 'Product Contract DTO Delivered to Checkout Service (Zero Country Branching)',
      workedNoIfElse: 'No country === "UK" and zero internal rule-* / market.id identifiers leaked.',
      workedChannelLabel: 'Surface',
      workedSteps: [
        {
          stepTitle: 'Step 1 · Seed Global Pool',
          scopeTag: 'global',
          explanation:
            'Global Commerce registers all 7 settlement rails (including COD for ID retail and Konbini for JP).',
        },
        {
          stepTitle: 'Step 2 · Narrow to EU Region',
          scopeTag: 'region:eu',
          explanation:
            'EU PSD2 policy applies restricted_intersect, keeping [card, apple_pay, sepa, paypal] and subtracting COD, Konbini & Google Pay.',
        },
        {
          stepTitle: 'Step 3 · UK Subtracts SEPA',
          scopeTag: 'country:UK',
          explanation:
            'Solving Shopify’s child-cannot-subtract gap, UK narrows to [card, apple_pay, paypal] — SEPA is cleanly removed.',
        },
        {
          stepTitle: 'Step 4 · Strip Rule IDs → DTO',
          scopeTag: 'Product Contract DTO',
          explanation:
            'Checkout code reads values["commerce.payment.allowed_methods"] keyed by context_hash — zero if-else branches.',
        },
      ],
      casesTitle: '3 Verified Real-World Industry Case Studies',
      casesSubtitle:
        'Every architectural boundary in domain-config-engine maps to documented production systems and postmortems. Click any case to load its live rules into Tab 2.',
      pitfallLabel: 'Documented Pitfall',
      engineFixLabel: 'How Engine Fixes It',
      sourcesLabel: 'Verified Sources',
      loadCaseBtn: 'Load Case in Resolver',
      marketMatrixTitle: 'Case 3 Snapshot · Multi-Market Payment, Minor-Unit, Tax & Statutory Matrix',
      marketMatrixSubtitle:
        'Verified technical & legal invariants across US / UK / JP / ID / SG (plus EU/DE SEPA & GDPR baseline) — click any market pill to inspect in Tab 2.',
      marketMatrixHeaders: [
        'Market',
        'Currency & Minor-Unit Trap',
        'Payment Rails & Async Hook',
        'Tax Display',
        'Statutory locked_floor / Disclosure',
        'Inspect',
      ],
      marketQuickLoad: 'Inspect',
      marketRows: [
        {
          countryCode: 'US',
          market: 'US (NA)',
          currencyMinor: 'USD (2 dec; $0.50 min)',
          paymentAsync: 'Cards + Link + ACH (up to 4 business days async)',
          taxDisplay: 'Tax-exclusive (Wayfair 45 states + DC)',
          statutoryFloor: 'CCPA opt-out · Express SMS consent',
        },
        {
          countryCode: 'UK',
          market: 'UK (EU)',
          currencyMinor: 'GBP (2 dec; £0.30 min)',
          paymentAsync: 'Cards + Apple Pay + PayPal (SEPA subtracted)',
          taxDisplay: 'VAT-inclusive (20% standard VAT)',
          statutoryFloor: '14-day cancellation · UK CRA 2015',
        },
        {
          countryCode: 'JP',
          market: 'JP (APAC)',
          currencyMinor: 'JPY (0-decimal; ¥500 = 500)',
          paymentAsync: 'Cards + Apple Pay + Konbini (3d async webhook)',
          taxDisplay: 'Tax-inclusive (10% consumption tax)',
          statutoryFloor: 'EMV 3DS floor=3 · Tokushoho Art. 11 & 12-6',
        },
        {
          countryCode: 'ID',
          market: 'ID (APAC)',
          currencyMinor: 'IDR (Adyen 0-dec vs Stripe 2-dec *00)',
          paymentAsync: 'Card + Google Pay + COD (dropped on digital)',
          taxDisplay: '11% PPN (VAT)',
          statutoryFloor: 'PP 80/2019 Bahasa ID · UU PDP · Kominfo PSE',
        },
        {
          countryCode: 'SG',
          market: 'SG (APAC)',
          currencyMinor: 'SGD (2 dec; S$0.50 min)',
          paymentAsync: 'Cards + PayNow QR / GrabPay',
          taxDisplay: '9% GST-inclusive (IRAS UEN invoice)',
          statutoryFloor: 'PDPA consent notice + GST invoice UEN',
        },
      ],
    },
    explorer: {
      market: 'Market',
      channel: 'Channel',
      industry: 'Industry',
      userState: 'User State',
      campaignStage: 'Campaign Stage',
      domain: 'Domain',
      allDomains: 'All 5 Domains',
      scenario: 'Scenario',
      kpiContextLabel: 'RuntimeContext (Single-Pass)',
      kpiLinterLabel: 'Static Boundary Linter',
      kpiLinterSub: '4-layer isolation & ACL check',
      kpiCostLabel: 'Max Explanation Cost',
      kpiCostBad: 'Shadow logic rejected',
      kpiCostOk: 'Declarative config budget ok',
      kpiSilentLabel: 'Silent 200-OK Risks',
      kpiSilentBad: 'Missing price/contract fallback',
      kpiSilentOk: 'All protocol contracts intact',
      kpiPromoLabel: 'Shared-Core Ready (≥3 Markets)',
      kpiPromoSub: (n) => `${n} active regional overrides`,
      pass: 'PASS',
      fail: 'FAIL',
      errShort: 'err',
      warnShort: 'warn',
      cellUnit: 'cell(s)',
      keyUnit: 'key(s)',
      snapshotTitle: '4-Layer Isolated Configuration Snapshot',
      snapshotSub:
        'Click any schema key to inspect its single-pass inheritance waterfall and provenance without brittle node IDs.',
      colKey: 'Schema Key',
      colDomain: 'Domain',
      colStrategy: 'Strategy',
      colBlast: 'Blast',
      colValue: 'Resolved Value',
      colScope: 'Winning Scope',
      guardrailTriggered: 'Guardrail Triggered',
      ownerLabel: 'Owner',
      domainLabel: 'Domain',
      ttlLabel: 'TTL',
      effectiveLabel: 'Effective Resolved Value',
      winningScopeLabel: 'Winning Scope',
      blastRadiusLabel: 'Blast Radius',
      blockedExpansionTitle: 'restricted_intersect Blocked Expansion:',
      blockedExpansionBody: (items) =>
        `Child market attempted to introduce [${items}] missing from parent allowlist.`,
      lockedFloorTitle: 'locked_floor Enforcement:',
      subtabProvenance: 'Provenance Waterfall',
      subtabContract: 'Product Contract DTO',
      subtabOfrep: 'OFREP v1 Flag',
      inputLabel: 'Input',
      resultLabel: 'Result',
      shadowedTitle: 'Shadowed / Narrowed Ancestor Values',
      contractIntro:
        'Read-only domain consumer contract (internal rule IDs stripped; product code depends only on typed values + context_hash):',
      ofrepIntro: 'OpenFeature Remote Evaluation Protocol (OFREP v1) output for this cell:',
    },
    guardrails: {
      presetsLabel: 'Rule Set / Fault Preset:',
      presetLabels: {
        uk_payment_narrowing: 'UK Narrowing + Floor Clamp',
        silent_200: 'Silent 200-OK Price Drop',
        shadow_tx: 'Shadow-Transaction (Cost=48)',
        cross_domain: 'Cross-Domain + Floor Attack',
        uk_bnpl_rollout: 'UK BNPL + Core Promotion',
        promoted: 'Apply 3-Market Core Promotion',
        baseline: 'Healthy Baseline',
      },
      editorKey: 'Target Key',
      editorDomain: 'Author Domain (ACL)',
      editorScope: 'Scope',
      editorScopePlaceholder: 'US / eu / web',
      editorValue: 'Proposed JSON Value',
      simulateBtn: 'Simulate Guardrails & Diff',
      invalidJson: 'Invalid JSON value',
      kpiImpacted: 'Matrix Cells Impacted',
      kpiImpactedSub: '5 Markets × 3 Industries × 2 Channels',
      kpiCritical: 'Critical (Money/Safety/Privacy)',
      kpiCriticalSub: (n) => `High-tier cells: ${n}`,
      kpiSilent: 'Silent 200-OK Breaks',
      kpiSilentBad: 'Blocked before Canary',
      kpiSilentOk: 'Zero protocol breaks',
      kpiGate: 'Boundary & ACL Gate',
      kpiGateApproved: 'PASSED',
      kpiGateBlocked: (n) => `REJECTED (${n} err)`,
      kpiGateSub: (markets) => `Affected markets: ${markets}`,
      kpiCostLabel: 'Peak Explanation Cost',
      kpiCostBad: 'Move to Plugin / Domain Service',
      kpiCostOk: 'Within declarative budget (≤ 20)',
      matrixTitle: 'Blast-Radius Matrix Diff (Market × Industry × Channel)',
      matrixSub:
        'Click any cell to inspect exact Before vs. After config values, blocked expansions, and Silent 200-OK contract diagnostics.',
      colMarket: 'Market',
      colColumns: [
        'Retail · App',
        'Retail · Web',
        'Digital · App',
        'Digital · Web',
        'B2B · App',
        'B2B · Web',
      ],
      statusSilent200: 'SILENT 200-OK',
      statusUnchanged: 'Unchanged',
      statusDiff: (n, risk) => `${n} diff (${risk})`,
      badgeBlockedExp: 'Blocked Exp',
      badgeFloorClamped: 'Floor Clamped',
      detailTitle: 'Cell Diff Detail',
      detailNoDiff: 'No key values changed for this context cell.',
      colDiffKey: 'Key',
      colDiffRisk: 'Risk',
      colDiffBefore: 'Before (Baseline)',
      colDiffAfter: 'After (Proposed)',
      colDiffNotes: 'Guardrail Notes',
      noteBlockedExp: (items) => `Blocked expansion: ${items}`,
      noteCleanDiff: 'Clean diff',
      linterTitle: 'Static "Shadow-Transaction" Boundary Linter (dce lint)',
      linterSub:
        'Detects shadow transaction math, Silent 200-OK contract drops, cross-domain ACL breaches, missing TTL/owners, and raw attribute leaks.',
      remediationLabel: 'Remediation:',
      triageLabel: 'Triage →',
      costTitle: 'Explanation Cost Scorer (Threshold = 20)',
      costSub:
        'Measures condition depth, cross-domain coupling, and expression complexity per rule.',
      colRuleId: 'Rule ID',
      colDepth: 'Depth',
      colXDom: 'X-Dom',
      colExpr: 'Expr',
      colTotal: 'Total',
      promoTitle: 'Shared-Core Promotion Detector (≥ 3 Markets)',
      promoSub:
        'Identical regional overrides stabilized across ≥ 3 markets promote cleanly into global core.',
      promoEmpty: 'All stabilized multi-market rules are already promoted to global core.',
      promoMarkets: (n, list) => `Markets (${n}): ${list}`,
      promoBtn: 'Promote to Global Core',
      promoNotice: (key, markets, count) =>
        `Promoted "${key}" across [${markets}] into global core — retired ${count} regional override(s).`,
    },
    release: {
      presetsLabel: 'Proposal Scenario:',
      presetLabels: {
        uk_bnpl_rollout: 'UK BNPL Launch (Critical · 2-Person)',
        jp_date_low: 'JP Date Format Copy (Low Risk · 1-Person)',
        silent_200: 'Silent 200-OK Card (Auto-Rejected)',
      },
      title: 'Unpaywalled 10-State Release State Machine',
      releaseLabel: 'Release',
      riskLabel: 'Risk:',
      twoPersonLabel: 'Two-Person Required:',
      yes: 'YES',
      no: 'NO',
      btnValidate: '1. Submit → Validating',
      btnAgentApprove: 'Test Agent Approval (Must Block)',
      btnApproveDomain: '2a. Domain Owner Sign-Off',
      btnApproveRegion: '2b. Regional Lead Sign-Off',
      btnRollout: '3. Rollout Canary (10%)',
      btnCanaryPass: '4a. Canary Pass → Active',
      btnCanaryFail: '4b. Inject Silent-200 Drop → Auto Rollback',
      btnRollback: 'Instant Snapshot Rollback',
      btnRevise: 'Revise → Draft',
      domainApprovalLabel: 'Domain Owner Approval:',
      regionalApprovalLabel: 'Regional Lead Approval:',
      pending: 'Pending',
      notRequiredLow: 'Not required (low risk)',
      targetSnapshot: 'Target Snapshot:',
      activeSnapshot: 'Active Production Snapshot:',
      none: 'none',
      rollbackMttr: (ms) => `Rollback MTTR: ${ms}ms`,
      auditTitle: 'Immutable Governance Audit Trail',
      ofrepTitle: 'Active Snapshot → OpenFeature / OFREP v1 Bridge',
      ofrepSub:
        'Zero vendor lock-in: live active snapshot compiled to standard OFREP evaluation JSON.',
      ofrepWebSuffix: 'Web',
      notices: {
        rejected: (reason) => `Rejected in Validating: ${reason}`,
        validatedPass: (state) => `Passed static boundary linter → ${state}`,
        lowRiskScheduled: 'Low-risk single-person approval satisfied → Scheduled.',
        awaitingRegional: 'Domain Owner approved. Awaiting distinct Regional Lead sign-off.',
        twoPersonComplete: 'Two-person approval complete (alice.commerce + claire.eu) → Scheduled.',
        canaryLive: 'Canary live at 10% traffic; monitoring 5xx and HTTP-200 silent price drops.',
        canaryPassed: 'All Canary guardrails passed (0 silent-200 drops) → Promoted to Active!',
        canaryBreach: (ms) =>
          `Canary Guardrail Triggered (17 HTTP-200 silent price drops despite 0.03% 5xx) → Deterministic Rollback in ${ms}ms!`,
        manualRollback: (ms) => `Rolled back to immutable baseline snapshot in ${ms}ms.`,
        revisedDraft: 'Reopened in Draft with clean rules.',
      },
      jpLowTitle: 'JP Product Card Date Format Copy Tweak (Low Risk)',
    },
    prGate: {
      openBtn: 'CI PR Gate Snippet',
      modalTitle: 'GitOps PR Gate · CI Workflow & CLI',
      modalSubtitle:
        'Drop this workflow into any repository to block shadow-tx logic, cross-domain ACL breaches, and Silent 200-OK contract drops before merge.',
      closeBtn: 'Close',
      workflowTitle: '1. GitHub Actions Workflow',
      workflowPath: '.github/workflows/dce-lint.yml',
      workflowDesc:
        'Ready-to-drop template from examples/github-action/dce-lint.yml. Runs dce lint --strict, 30-cell blast-radius diff, and shared-core promotion checks on pull requests.',
      copyWorkflowBtn: 'Copy Workflow YAML',
      cliTitle: '2. Local / CI CLI Gate Commands',
      cliDesc:
        'Run directly via npx dce (when installed) or zero-install npx --package=domain-config-engine@^1.2.0 dce.',
      copyCliBtn: 'Copy CLI Commands',
      copiedBtn: 'Copied ✓',
    },
  },
  zh: {
    pageTitle: 'domain-config-engine — 四页签数据模型、真实案例与溯源浏览器',
    subtitle: '四层隔离配置引擎 · 真实跨国行业案例 · 影子交易边界护栏 · 10 态灰度与回滚',
    githubRepo: 'GitHub 仓库',
    darkMode: '深色模式',
    lightMode: '浅色模式',
    langToggleLabel: '中文 / EN',
    resetDemo: '重置演示',
    navAriaLabel: '功能页签导航',
    tabs: {
      overview: '1. 数据模型与真实案例',
      explorer: '2. 单次解析与溯源瀑布',
      guardrails: '3. 边界护栏与爆炸半径',
      release: '4. 10 态灰度与回滚',
    },
    overview: {
      heroEyebrow: '30 秒架构导览 · MECE 四页签',
      heroTitle: '将“有哪些能力、法规怎么定、前端展示啥、何时灰度上线”彻底拆入四个隔离层',
      heroLead:
        '当国家、渠道、税费口径、支付通道和 UI 开关混在同一个无类型 JSON 里时，任何改动都难以预测爆炸半径。domain-config-engine 将三维矩阵一次性解析为不可变 DTO，并附带逐层溯源证据链。',
      jumpDiagram: '四段式数据模型',
      jumpWorked: '30 秒英国结账推演',
      jumpCases: '三个真实行业案例',
      diagramTitle: '30 秒读懂四段式数据模型',
      diagramSubtitle:
        '每次解析按（作用域层级 × 四层语义隔离 × 四种合并策略）单遍求值 → 产出带溯源的单元格与无节点 ID 契约 DTO。',
      diagramParts: {
        scopeTitle: '1. 作用域继承层级',
        scopeItems: [
          'global（全局默认核心）',
          '→ region（na / eu / apac）',
          '→ country（US / UK / JP / ID / SG）',
          '→ channel（app / web）+ 业务切片',
        ],
        layersTitle: '2. 四个隔离配置层',
        layersItems: [
          '[L1] 能力层 Capability（布尔开关）',
          '[L2] 业务策略 Policy（税率/支付/底线）',
          '[L3] 展示层 Presentation（字段/格式）',
          '[L4] 编排层 Orchestration（有界阶段）',
        ],
        mergeTitle: '3. 四种强类型合并策略',
        mergeItems: [
          'override — 子级覆盖父级',
          'additive_union — 父级 ∪ 子级叠加',
          'restricted_intersect — 父级 ∩ 子级缩减',
          'locked_floor — 不可降级法规/风控底线',
        ],
        outputTitle: '4. 业务消费输出契约',
        outputItems: [
          '解析结果 + SHA-256 context_hash',
          '逐层合并溯源瀑布流（Provenance）',
          'Domain Consumer DTO（剥离规则 ID）',
          'OpenFeature / OFREP v1 标准导出',
        ],
      },
      mergeMatrixTitle: '四种合并策略如何拦截真实线上事故',
      mergeRows: [
        {
          strategy: 'override',
          rule: 'child ?? parent（最具体层级覆盖）',
          solves: '币种（USD → GBP → JPY）、含税/税前展示口径、Shopify Market Metafields。',
        },
        {
          strategy: 'additive_union',
          rule: 'parent ∪ child（只增不减）',
          solves: '合规声明叠层累加（GDPR + 英国消费者权益法 + App ATT）、目录集合。',
        },
        {
          strategy: 'restricted_intersect',
          rule: 'parent ∩ child（仅允许子级缩减，严禁越权新增）',
          solves: '解决 Shopify 子市场不能扣减的缺口：英国从欧盟白名单减去 SEPA，并拦截 crypto_voucher。',
        },
        {
          strategy: 'locked_floor',
          rule: 'max(child, 法规/风控底线)',
          solves: '阻止大促实验把 3DS 风控等级压低到 2 以下；日本强制加严至 3。',
        },
      ],
      workedTitle: '30 秒推演示例（引擎实时求值）',
      workedQuestion: '为什么英国结账页无需写一行国家 if-else，就能自动隐藏 SEPA 和货到付款（COD）？',
      workedSubtitle:
        '点击下方任意步骤，观察 commerce.payment.allowed_methods 如何从全球 7 种支付方式逐层确定性收敛到英国结账页。',
      workedShowAll: '展开全部 4 步',
      workedOpenInResolver: '在 Tab 2 解析器中实时查看 →',
      workedDtoLabel: '交付给交易服务的消费契约 DTO（零国家分支判断）',
      workedNoIfElse: '代码中零 country === "UK" 判断，且完全不暴露内部 rule-* 或 market.id。',
      workedChannelLabel: '端类型',
      workedSteps: [
        {
          stepTitle: '第 1 步 · 全局支付池种子',
          scopeTag: 'global',
          explanation: '全局交易域注册全部 7 种可用轨道（含印尼零售 COD 与日本便利店 Konbini）。',
        },
        {
          stepTitle: '第 2 步 · 收窄至欧盟大区',
          scopeTag: 'region:eu',
          explanation:
            '欧盟 PSD2 策略执行 restricted_intersect，仅保留 [card, apple_pay, sepa, paypal]，减去 COD、Konbini 与 Google Pay。',
        },
        {
          stepTitle: '第 3 步 · 英国依法减去 SEPA',
          scopeTag: 'country:UK',
          explanation:
            '直接填补 Shopify 子市场无法扣减的缺口，英国缩减为 [card, apple_pay, paypal]，SEPA 被干净剔除。',
        },
        {
          stepTitle: '第 4 步 · 剥离节点 ID 输出 DTO',
          scopeTag: 'Product Contract DTO',
          explanation:
            '结账服务只消费带 context_hash 的 values["commerce.payment.allowed_methods"]，零硬编码分支。',
        },
      ],
      casesTitle: '三个经核验的真实行业案例',
      casesSubtitle:
        '引擎的每项护栏都源自公开披露的架构演进与线上故障复盘。点击任意案例卡片按钮，即可一键载入 Tab 2 解析器实时验证。',
      pitfallLabel: '公开故障 / 架构缺口',
      engineFixLabel: '本引擎解法',
      sourcesLabel: '一手核验信源',
      loadCaseBtn: '载入此案例到解析器',
      marketMatrixTitle: '案例 3 速查矩阵 · 多国支付精度、异步确认、税费与法规底线',
      marketMatrixSubtitle:
        '覆盖 US / UK / JP / ID / SG（及 EU/DE SEPA 与 GDPR 基线）的真实技术与合规约束——点击任意国家即可跳至 Tab 2 实时解析。',
      marketMatrixHeaders: [
        '市场',
        '币种与最小单位陷阱',
        '支付通道与异步 Webhook',
        '税费展示口径',
        '不可降级法规底线（locked_floor）',
        '查看解析',
      ],
      marketQuickLoad: '载入查看',
      marketRows: [
        {
          countryCode: 'US',
          market: '美国 US (NA)',
          currencyMinor: 'USD（2 位小数；最低 $0.50）',
          paymentAsync: 'Cards + Link + ACH（最长 T+4 工作日异步到账）',
          taxDisplay: '税前价（Wayfair 45 州+DC 经济关联）',
          statutoryFloor: 'CCPA 退出权 · 短信营销书面同意',
        },
        {
          countryCode: 'UK',
          market: '英国 UK (EU)',
          currencyMinor: 'GBP（2 位小数；最低 £0.30）',
          paymentAsync: 'Cards + Apple Pay + PayPal（已减去 SEPA）',
          taxDisplay: '含税价（20% 标准 VAT）',
          statutoryFloor: '14 天无理由撤回 · 英国消费者权益法 2015',
        },
        {
          countryCode: 'JP',
          market: '日本 JP (APAC)',
          currencyMinor: 'JPY（零小数：¥500 即 500）',
          paymentAsync: 'Cards + Apple Pay + Konbini（3 天有效期，异步回调）',
          taxDisplay: '含税总额展示（10% 消费税）',
          statutoryFloor: 'EMV 3DS 底线=3 · 特定商业交易法 11 & 12-6 条',
        },
        {
          countryCode: 'ID',
          market: '印尼 ID (APAC)',
          currencyMinor: 'IDR（Adyen 0 位小数 vs Stripe 2 位末位 00）',
          paymentAsync: 'Card + Google Pay + COD（数字商品自动剔除 COD）',
          taxDisplay: '11% PPN 增值税',
          statutoryFloor: 'PP 80/2019 印尼语披露 · UU PDP · Kominfo PSE',
        },
        {
          countryCode: 'SG',
          market: '新加坡 SG (APAC)',
          currencyMinor: 'SGD（2 位小数；最低 S$0.50）',
          paymentAsync: 'Cards + PayNow 扫码 / GrabPay',
          taxDisplay: '9% 含 GST 标价（发票须含 UEN）',
          statutoryFloor: 'PDPA 隐私同意书 + 税务发票 UEN',
        },
      ],
    },
    explorer: {
      market: '国家市场',
      channel: '端类型',
      industry: '行业',
      userState: '用户状态',
      campaignStage: '活动阶段',
      domain: '业务域筛选',
      allDomains: '全部 5 个业务域',
      scenario: '预设场景',
      kpiContextLabel: '单遍上下文 RuntimeContext',
      kpiLinterLabel: '静态边界检查器',
      kpiLinterSub: '四层隔离与域写权限校验',
      kpiCostLabel: '最高解释成本',
      kpiCostBad: '已拦截影子交易逻辑',
      kpiCostOk: '声明式配置预算健康',
      kpiSilentLabel: '200-OK 静默故障风险',
      kpiSilentBad: '缺少价格/契约兜底',
      kpiSilentOk: '全部协议契约完整',
      kpiPromoLabel: '可晋升共享核心（≥3 市场）',
      kpiPromoSub: (n) => `当前活跃区域例外：${n} 条`,
      pass: '通过',
      fail: '拦截',
      errShort: '错误',
      warnShort: '警告',
      cellUnit: '个单元',
      keyUnit: '个配置键',
      snapshotTitle: '四层隔离配置实时快照',
      snapshotSub: '点击任意配置键，在右侧查看不依赖内部节点 ID 的逐层继承瀑布流与下游契约。',
      colKey: '配置键',
      colDomain: '归属域',
      colStrategy: '合并策略',
      colBlast: '爆炸面',
      colValue: '最终解析值',
      colScope: '生效层级',
      guardrailTriggered: '触发护栏',
      ownerLabel: '负责人',
      domainLabel: '归属域',
      ttlLabel: '复核 TTL',
      effectiveLabel: '最终生效值',
      winningScopeLabel: '胜出作用域',
      blastRadiusLabel: '爆炸半径',
      blockedExpansionTitle: 'restricted_intersect 拦截越权扩权：',
      blockedExpansionBody: (items) => `子市场试图引入父级白名单中不存在的选项 [${items}]。`,
      lockedFloorTitle: 'locked_floor 底线强制生效：',
      subtabProvenance: '继承溯源瀑布',
      subtabContract: '领域消费契约 DTO',
      subtabOfrep: 'OFREP v1 标志',
      inputLabel: '输入值',
      resultLabel: '合并结果',
      shadowedTitle: '被覆盖或收窄的上级历史值',
      contractIntro:
        '只读领域消费契约（已剥离所有内部规则 ID；业务代码仅依赖强类型值与 context_hash）：',
      ofrepIntro: '该配置键对应的 OpenFeature 远程求值协议（OFREP v1）标准输出：',
    },
    guardrails: {
      presetsLabel: '规则集 / 故障注入预设：',
      presetLabels: {
        uk_payment_narrowing: '英国交集缩减 + 底线钳制',
        silent_200: '200-OK 静默丢价故障',
        shadow_tx: '影子交易公式（成本=48）',
        cross_domain: '跨域越权写 + 底线攻击',
        uk_bnpl_rollout: '英国分期上线 + 核心晋升',
        promoted: '应用三国共享核心晋升',
        baseline: '健康基线',
      },
      editorKey: '目标配置键',
      editorDomain: '写入域 (ACL)',
      editorScope: '作用域',
      editorScopePlaceholder: 'US / eu / web',
      editorValue: '拟变更 JSON 值',
      simulateBtn: '运行边界检查与爆炸矩阵',
      invalidJson: 'JSON 格式非法',
      kpiImpacted: '受影响矩阵单元',
      kpiImpactedSub: '5 市场 × 3 行业 × 2 端',
      kpiCritical: '关键级单元（资金/安全/隐私）',
      kpiCriticalSub: (n) => `高风险单元：${n} 个`,
      kpiSilent: '200-OK 静默故障数',
      kpiSilentBad: '灰度前已被拦截',
      kpiSilentOk: '零协议契约破坏',
      kpiGate: '静态护栏与 ACL 门禁',
      kpiGateApproved: '通过检查',
      kpiGateBlocked: (n) => `已拒绝（${n} 项错误）`,
      kpiGateSub: (markets) => `波及市场：${markets}`,
      kpiCostLabel: '峰值解释成本',
      kpiCostBad: '须重构为插件或领域服务',
      kpiCostOk: '处于声明式预算内（≤ 20）',
      matrixTitle: '爆炸半径矩阵对比（市场 × 行业 × 端）',
      matrixSub: '点击任意矩阵单元格，查看变更前后精确对比、越权拦截记录与 200-OK 静默故障诊断。',
      colMarket: '市场',
      colColumns: [
        '零售 · App',
        '零售 · Web',
        '数字 · App',
        '数字 · Web',
        'B2B · App',
        'B2B · Web',
      ],
      statusSilent200: '200 静默故障',
      statusUnchanged: '无变化',
      statusDiff: (n, risk) => `${n} 项变更 (${risk})`,
      badgeBlockedExp: '拦截扩权',
      badgeFloorClamped: '底线钳制',
      detailTitle: '单元格变更明细',
      detailNoDiff: '当前上下文单元格无配置值发生变化。',
      colDiffKey: '配置键',
      colDiffRisk: '风险面',
      colDiffBefore: '变更前（基线）',
      colDiffAfter: '变更后（提案）',
      colDiffNotes: '护栏记录',
      noteBlockedExp: (items) => `拦截越权扩权：${items}`,
      noteCleanDiff: '合规变更',
      linterTitle: '静态“影子交易”边界检查器 (dce lint)',
      linterSub:
        '自动识别配置内算价公式、200-OK 静默契约破坏、跨域 ACL 越权、缺失 TTL/负责人及原始请求头泄漏。',
      remediationLabel: '修复建议：',
      triageLabel: '分流去向 →',
      costTitle: '解释成本评分器（阈值 = 20）',
      costSub: '量化每条规则的条件嵌套深度、跨域耦合度与表达式复杂度。',
      colRuleId: '规则 ID',
      colDepth: '深度',
      colXDom: '跨域',
      colExpr: '表达式',
      colTotal: '总分',
      promoTitle: '共享核心晋升检测（≥ 3 个市场稳定重复）',
      promoSub: '当相同区域例外在 ≥ 3 个市场稳定出现时，自动建议收拢回 global 全局核心。',
      promoEmpty: '当前所有跨国一致规则均已晋升至全局核心。',
      promoMarkets: (n, list) => `覆盖市场（${n} 个）：${list}`,
      promoBtn: '一键晋升至全局核心',
      promoNotice: (key, markets, count) =>
        `已将 "${key}" 从 [${markets}] 晋升至 global 全局核心，并清理 ${count} 条重复区域例外。`,
    },
    release: {
      presetsLabel: '发布提案场景：',
      presetLabels: {
        uk_bnpl_rollout: '英国分期上线（Critical · 双人审批）',
        jp_date_low: '日本日期格式微调（Low · 单人审批）',
        silent_200: '200-OK 丢价错误卡片（校验期自动驳回）',
      },
      title: '无付费墙 10 状态发布治理机',
      releaseLabel: '发布单',
      riskLabel: '风险等级：',
      twoPersonLabel: '强制双人审批：',
      yes: '是',
      no: '否',
      btnValidate: '1. 提交静态校验 → Validating',
      btnAgentApprove: '测试 AI Agent 审批（必拦截）',
      btnApproveDomain: '2a. 业务域负责人签批',
      btnApproveRegion: '2b. 区域负责人签批',
      btnRollout: '3. 启动灰度 Canary (10%)',
      btnCanaryPass: '4a. 灰度健康通过 → Active',
      btnCanaryFail: '4b. 注入 200-OK 丢价 → 自动回滚',
      btnRollback: '毫秒级快照回滚',
      btnRevise: '修订重开 → Draft',
      domainApprovalLabel: '业务域负责人签批：',
      regionalApprovalLabel: '区域负责人签批：',
      pending: '待签批',
      notRequiredLow: '无需（低风险变更）',
      targetSnapshot: '目标快照：',
      activeSnapshot: '线上生效快照：',
      none: '无',
      rollbackMttr: (ms) => `回滚耗时 MTTR：${ms}ms`,
      auditTitle: '不可变治理审计日志',
      ofrepTitle: '线上生效快照 → OpenFeature / OFREP v1 桥接',
      ofrepSub: '零厂商锁定：将当前 Active 快照即时编译为标准 OFREP 求值 JSON。',
      ofrepWebSuffix: 'Web 端',
      notices: {
        rejected: (reason) => `静态校验阶段已驳回：${reason}`,
        validatedPass: (state) => `静态边界检查全部通过 → ${state}`,
        lowRiskScheduled: '低风险单人签批完成 → Scheduled（已排期）。',
        awaitingRegional: '业务域负责人已签批，等待另一位区域负责人独立签批。',
        twoPersonComplete: '双人独立签批完成（alice.commerce + claire.eu）→ Scheduled。',
        canaryLive: 'Canary 灰度已放量 10% 流量；持续监测 5xx 与 HTTP-200 静默丢价指标。',
        canaryPassed: '灰度护栏全部通过（0 次 200 静默丢价）→ 已正式切换为 Active！',
        canaryBreach: (ms) =>
          `触发灰度护栏熔断（5xx 仅 0.03%，但检测到 17 次 200 静默丢价）→ ${ms}ms 内完成确定性回滚！`,
        manualRollback: (ms) => `已在 ${ms}ms 内回滚至上一个不可变基线快照。`,
        revisedDraft: '已用干净规则重新打开为 Draft 草稿。',
      },
      jpLowTitle: '日本商品卡片日期格式微调（低风险）',
    },
    prGate: {
      openBtn: '复制 PR 门禁配置',
      modalTitle: 'GitOps PR 门禁 · CI 工作流与 CLI 命令',
      modalSubtitle:
        '将下方工作流放入任意仓库，即可在合并前自动拦截影子交易逻辑、跨域 ACL 越权与 200-OK 静默丢价故障。',
      closeBtn: '关闭',
      workflowTitle: '1. GitHub Actions PR 门禁工作流',
      workflowPath: '.github/workflows/dce-lint.yml',
      workflowDesc:
        '对应仓库 examples/github-action/dce-lint.yml，开箱即用。PR 变更配置时自动执行 dce lint --strict、30 单元爆炸半径对比与共享核心晋升检测。',
      copyWorkflowBtn: '一键复制 Workflow YAML',
      cliTitle: '2. 本地与 CI CLI 门禁命令',
      cliDesc:
        '在已安装依赖的仓库直接运行 npx dce，或无需预先安装直接运行 npx --package=domain-config-engine@^1.2.0 dce。',
      copyCliBtn: '一键复制 CLI 命令',
      copiedBtn: '已复制 ✓',
    },
  },
};

export function localizeLayer(layer: ConfigLayer, lang: UiLang): string {
  if (lang === 'en') {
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
  switch (layer) {
    case 'capability':
      return '1. 能力层 (Capability)';
    case 'business_policy':
      return '2. 业务策略层 (Policy)';
    case 'presentation':
      return '3. 展示层 (Presentation)';
    case 'orchestration':
      return '4. 编排层 (Orchestration)';
  }
}

export function localizeDomain(domain: DomainName, lang: UiLang): string {
  if (lang === 'en') return domain;
  switch (domain) {
    case 'commerce':
      return '交易域 commerce';
    case 'search':
      return '搜索域 search';
    case 'growth':
      return '增长域 growth';
    case 'operations':
      return '运营域 operations';
    case 'content':
      return '内容域 content';
  }
}

export function localizeIndustry(ind: IndustryCode, lang: UiLang): string {
  if (lang === 'en') return ind;
  switch (ind) {
    case 'retail':
      return '零售 (retail)';
    case 'digital_goods':
      return '数字商品 (digital_goods)';
    case 'b2b':
      return '企业 B2B (b2b)';
  }
}

export function localizeUserState(u: UserStateCode, lang: UiLang): string {
  if (lang === 'en') return u;
  switch (u) {
    case 'anonymous':
      return '访客 (anonymous)';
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
      return '资金 money';
    case 'entitlement':
      return '权益 entitlement';
    case 'safety':
      return '风控 safety';
    case 'privacy':
      return '隐私 privacy';
    case 'high_traffic':
      return '高流量 high_traffic';
    case 'cosmetic':
      return '展示 cosmetic';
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
      return '种子初始化';
    case 'override':
      return '覆盖 override';
    case 'union':
      return '并集追加 union';
    case 'intersect':
      return '交集缩减 intersect';
    case 'locked_clamp':
      return '底线钳制 clamp';
    case 'blocked_expansion':
      return '拦截越权扩权';
    case 'unchanged':
      return '保持不变';
  }
}

export function localizeScenarioTitle(id: DemoScenarioId, lang: UiLang): string {
  if (lang === 'en') {
    switch (id) {
      case 'baseline':
        return 'Governed Baseline (Clean)';
      case 'uk_payment_narrowing':
        return 'Merge Guardrails: Intersect + Floor Clamp';
      case 'uk_bnpl_rollout':
        return 'UK BNPL Rollout + Core Promotion';
      case 'silent_200':
        return 'Fault: Silent 200-OK Price Drop';
      case 'shadow_tx':
        return 'Fault: Shadow-Transaction Formula';
      case 'cross_domain':
        return 'Fault: Cross-Domain Growth Override';
    }
  }
  switch (id) {
    case 'baseline':
      return '合规多市场基线（健康）';
    case 'uk_payment_narrowing':
      return '合并护栏：交集拦截扩权 + 底线钳制';
    case 'uk_bnpl_rollout':
      return '英国分期上线 + 共享核心晋升';
    case 'silent_200':
      return '故障注入：200-OK 静默丢价';
    case 'shadow_tx':
      return '故障注入：影子交易算价公式';
    case 'cross_domain':
      return '故障注入：跨域越权覆盖与底线削弱';
  }
}

export function localizeMergeTraceNote(step: MergeTraceStep, lang: UiLang): string {
  if (lang === 'en') return step.note;
  switch (step.action) {
    case 'seed':
      return `按 Schema 默认值初始化（合并策略：${step.scope_label}）`;
    case 'blocked_expansion':
      return `已按父级白名单执行交集缩减，并拦截未授权新增项 [${(step.blocked_items ?? []).join(', ')}]`;
    case 'locked_clamp':
      return `尝试降低安全/合规底线已被 locked_floor 强制钳制，继续维持受保护底线`;
    case 'intersect':
      return `在 ${step.scope_label} 执行 restricted_intersect，从父级允许列表中合法剔除冗余项`;
    case 'union':
      return `在 ${step.scope_label} 通过 additive_union 累加追加必选合规条款`;
    case 'override':
      return `在 ${step.scope_label} 生效局部覆盖（或加严安全底线）`;
    case 'unchanged':
      return `${step.scope_label} 规则与当前继承结果一致，未改变有效集合`;
  }
}

export function localizeShadowReason(sv: ShadowedValue, lang: UiLang): string {
  if (lang === 'en') return sv.reason;
  if (sv.reason.startsWith('Overridden by ')) {
    return `被 ${sv.reason.replace('Overridden by ', '')} 覆盖`;
  }
  if (sv.reason.startsWith('Narrowed at ')) {
    return `在 ${sv.reason.replace('Narrowed at ', '')} 被交集收窄`;
  }
  if (sv.reason.startsWith('Blocked downgrade')) {
    return `越权降低底线尝试已被 locked_floor 拦截`;
  }
  if (sv.reason.startsWith('Raised floor')) {
    return `安全底线被子市场主动加严`;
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
    return `已拦截 ${blockMatch[2]} 将底线降级为 ${blockMatch[1]} 的尝试，强制维持 locked_floor = ${blockMatch[3]}`;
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
    case 'DCE_SHADOW_TRANSACTION':
      return {
        message: `规则 "${d.rule_id ?? d.key}"（${d.layer ?? 'config'}）触发影子交易反模式：试图在配置层直接计算价格、优惠或条件交易数学。`,
        remediation: `从配置层移除算价/脚本表达式，将该行为逻辑下沉至独立 Plugin 插件或交易领域模型。`,
      };
    case 'DCE_EXPLANATION_COST_EXCEEDED':
      return {
        message: `规则 "${d.rule_id ?? d.key}" 的解释成本达到 ${d.explanation_cost ?? '>20'}（超过上限 20），配置已演变为隐蔽代码。`,
        remediation: `拆分嵌套条件与跨域依赖，或按分流决策树重构为独立插件 / 领域服务。`,
      };
    case 'DCE_EXPLANATION_COST_ELEVATED':
      return {
        message: `规则 "${d.rule_id ?? d.key}" 的解释成本偏高（${d.explanation_cost ?? '>12'}）。`,
        remediation: `建议精简条件切片，或将结构差异抽离为显式协议（Protocol）。`,
      };
    case 'DCE_RAW_ATTRIBUTE_LEAK':
      return {
        message: `规则 "${d.rule_id ?? d.key}" 直接读取原始请求属性（如请求头/IP），绕过了入口统一的 RuntimeContext。`,
        remediation: `在边缘网关一次性解析为不可变 RuntimeContext，禁止在配置规则里重复解析原始请求头。`,
      };
    case 'DCE_SILENT_200_CONTRACT_DROP':
      return {
        message: `检测到 HTTP 200-OK 静默故障风险（${d.key}）：开启结账能力时却删掉了强制展示字段（price / currency）且未声明降级协议。`,
        remediation: `恢复 price 与 currency 等必选契约字段，或在 Protocol 层提供类型化兜底展示。`,
      };
    case 'DCE_SILENT_200_ZERO_SUPPLY':
      return {
        message: `检测到 HTTP 200-OK 零供给故障（${d.key}）：交集运算后可用支付方式被削减为空集。`,
        remediation: `确保 restricted_intersect 在各市场至少保留一种有效支付轨道。`,
      };
    case 'DCE_SILENT_200_ORCHESTRATION_BYPASS':
      return {
        message: `编排安全失败（${d.key}）：执行阶段序列缺少必需阶段或 render 越过了 policy_eval。`,
        remediation: `保持有界 DAG 执行顺序：必须在 policy_eval 与 protocol_shape 之后再进入 render。`,
      };
    case 'DCE_CROSS_DOMAIN_WRITE':
      return {
        message: `域写权限 ACL 越权：规则 "${d.rule_id ?? d.key}" 所属的 "${d.domain}" 域无权改写 "${d.key}"。`,
        remediation: `跨业务域协作请输出 "${d.domain}.*" 只读上下文信号，严禁直接篡改交易域核心策略。`,
      };
    case 'DCE_LOCKED_FLOOR_VIOLATION':
      return {
        message: `底线锁冲突：规则 "${d.rule_id ?? d.key}" 试图将 "${d.key}" 降至受保护的 locked_floor 以下。`,
        remediation: `保持数值不低于合规安全底线；促销活动或区域覆盖不得削弱风控门槛。`,
      };
    case 'DCE_SHARED_CORE_PROMOTION':
      return {
        message: `键 "${d.key}" 在 ≥ 3 个市场稳定出现完全一致的区域例外配置，已满足“共享核心晋升”条件。`,
        remediation: `点击右侧“一键晋升至全局核心”或执行 dce promote --key ${d.key}，收拢重复区域规则。`,
      };
    case 'DCE_ZERO_HIT_STALE_RULE':
      return {
        message: `规则 "${d.rule_id ?? d.key}" 近 30 天命中数为 0，属于僵尸/过期规则候选。`,
        remediation: `核查流量路由后将其流转至 Deprecated / Archived 归档清理。`,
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
    return '初始化已验证的基线生效快照';
  }
  if (ev.note.includes('Author created Draft release')) {
    return '作者创建 Draft 发布草案';
  }
  if (ev.note.includes('Agent submitted Draft proposal')) {
    return 'AI Agent 提交 Draft 提案（必须由人类工程师审批）';
  }
  if (ev.note.includes('Entered automated static boundary linter')) {
    return '进入自动静态边界检查与 200-OK 静默故障验证';
  }
  if (ev.note.startsWith('Lint passed')) {
    return '静态边界检查通过，进入待双人签批阶段';
  }
  if (ev.note.includes('awaiting second distinct sign-off')) {
    return '已记录首位负责人签批，等待另一位独立签批人确认';
  }
  if (ev.note.startsWith('Two-person approval satisfied')) {
    return '双人独立签批完成，发布单已进入 Scheduled 排期';
  }
  if (ev.note.startsWith('Single-owner low-risk approval')) {
    return '低风险单人审批通过，发布单已进入 Scheduled 排期';
  }
  if (ev.note.startsWith('Started canary rollout')) {
    return '已启动 10% 流量 Canary 灰度发布，持续监控 5xx 与静默丢价指标';
  }
  if (ev.note.startsWith('Canary guardrails passed')) {
    return 'Canary 护栏全部通过（0 次 200 静默丢价），正式切流为 Active';
  }
  if (ev.note.startsWith('Superseded by')) {
    return `已被新发布 ${ev.note.replace('Superseded by ', '')} 接替并标记为 Deprecated`;
  }
  if (ev.note.includes('Canary guardrail breach') || ev.note.includes('Manual incident rollback')) {
    return '触发 Canary 护栏告警或人工指令，已瞬间回滚至上一个不可变快照';
  }
  if (ev.note.includes('Reopened in Draft')) {
    return '已使用修订后规则重新开启为 Draft 状态';
  }
  return ev.note;
}
