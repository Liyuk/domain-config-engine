import type {
  CampaignStage,
  ChannelCode,
  CountryCode,
  IndustryCode,
  UserStateCode,
} from '../types.ts';
import type { DemoScenarioId } from './dataset.ts';

export type IndustryCaseId =
  | 'shopify_markets'
  | 'flag_sprawl_200'
  | 'multi_market_compliance';

export interface VerifiedCitation {
  label_en: string;
  label_zh: string;
  url: string;
}

export interface IndustryCasePreset {
  id: IndustryCaseId;
  badge_en: string;
  badge_zh: string;
  title_en: string;
  title_zh: string;
  summary_en: string;
  summary_zh: string;
  pitfall_en: string;
  pitfall_zh: string;
  engine_fix_en: string;
  engine_fix_zh: string;
  resolver_target: {
    scenario: DemoScenarioId;
    country: Exclude<CountryCode, 'GLOBAL'>;
    channel: ChannelCode;
    industry: IndustryCode;
    user_state: UserStateCode;
    campaign_stage: CampaignStage;
    selectedKey: string;
    contractTab: 'provenance' | 'contract' | 'ofrep';
  };
  citations: readonly VerifiedCitation[];
}

export const REAL_INDUSTRY_CASES: readonly IndustryCasePreset[] = [
  {
    id: 'shopify_markets',
    badge_en: 'Case 1 · Commerce Inheritance',
    badge_zh: '案例 1 · 电商市场继承',
    title_en: 'Shopify Markets: Inheritance & Catalog Subtraction Gap',
    title_zh: 'Shopify Markets：继承语义与子市场扣减缺口',
    summary_en:
      'Shopify separates the shared commerce core from per-request Market Context (@inContext) across a 4-level precedence stack (Company > Retail POS > Region > Store Default) and splits Presentment, Shop, and Settlement currencies.',
    summary_zh:
      'Shopify 将共享交易核心与请求边界的 Market Context（@inContext）分离，按四级优先级栈解析，并将展示币种、店铺本位币与结算币种拆分为三条账本平面。',
    pitfall_en:
      'Override vs. additive inheritance has a documented gap: child markets cannot subtract inherited additive Catalogs/WebPresences, and targeting raw market.id/handle silently broke once nested sub-markets shipped (deprecated API 2025-04, removal 2027-01).',
    pitfall_zh:
      '其覆盖与加法继承存在公开缺口：子市场无法从父级加法目录中反向删减条目；同时硬编码 market.id/handle 在引入嵌套子市场后会静默失效（2025-04 弃用，2027-01 移除）。',
    engine_fix_en:
      'restricted_intersect lets UK subtract SEPA from EU rails while blocking unauthorized "crypto_voucher" expansion, and Product Contract DTO strips all internal rule/node IDs.',
    engine_fix_zh:
      'restricted_intersect 允许英国从欧盟支付白名单中合法减去 SEPA 并拦截越权新增的 crypto_voucher；Product Contract DTO 彻底剥离内部规则与节点 ID。',
    resolver_target: {
      scenario: 'uk_payment_narrowing',
      country: 'UK',
      channel: 'web',
      industry: 'retail',
      user_state: 'anonymous',
      campaign_stage: 'flash_sale',
      selectedKey: 'commerce.payment.allowed_methods',
      contractTab: 'provenance',
    },
    citations: [
      {
        label_en: 'Shopify Dev: Markets Inheritance',
        label_zh: 'Shopify 官方文档：市场继承',
        url: 'https://shopify.dev/docs/apps/build/markets/market-inheritance',
      },
      {
        label_en: 'Shopify Dev: Migrate to Market Metafields',
        label_zh: 'Shopify 官方文档：迁移至 Market Metafields',
        url: 'https://shopify.dev/docs/apps/build/markets/migrate-to-market-metafields',
      },
      {
        label_en: 'Hydrogen: Multi-Market Context',
        label_zh: 'Hydrogen 多市场请求边界',
        url: 'https://shopify.dev/docs/storefronts/hydrogen/markets',
      },
    ],
  },
  {
    id: 'flag_sprawl_200',
    badge_en: 'Case 2 · Flag Sprawl & 200-OK',
    badge_zh: '案例 2 · 开关失控与 200 静默故障',
    title_en: 'Knight Capital / Slack / LaunchDarkly: Flag Sprawl Governance',
    title_zh: 'Knight Capital / Slack / LaunchDarkly：开关失控治理',
    summary_en:
      'Knight Capital (2012) lost $440M–$460M in 45 minutes when a partial deploy reactivated a stale 2003 flag; Slack (2020) suffered a 6-hour outage after a 3-minute flag rollback left stale HAProxy state.',
    summary_zh:
      'Knight Capital（2012）因部分部署复用 2003 年遗留开关位在 45 分钟内亏损 4.4–4.6 亿美元；Slack（2020）因回滚布尔开关后残留 HAProxy 状态导致 6 小时故障。',
    pitfall_en:
      'Mixing UI toggles, pricing rules, and routing in flat booleans without owners or TTLs causes silent HTTP 200-OK revenue drops that evade 5xx alarms. LaunchDarkly & Flagsmith counter with 30-day stale detection, permanent flags, RBAC approvals, and OpenFeature/OFREP.',
    pitfall_zh:
      '把 UI 显隐、算价和路由混入无归属与无 TTL 的扁平开关，会引发绕过 5xx 告警的 HTTP 200 OK 静默故障。LaunchDarkly 与 Flagsmith 通过 30 天过期检测、永久开关标记、审批门控与 OFREP 加以遏制。',
    engine_fix_en:
      'Enforces owning_domain ACLs, mandatory ttl_or_review_date, Explanation Cost <= 20, and Silent 200-OK contract guards to block inline pricing formulas inside Presentation config.',
    engine_fix_zh:
      '强制校验 owning_domain 写权限、ttl_or_review_date 生命周期、解释成本 <= 20 门禁与 HTTP 200 静默契约守卫，拦截混入展示层的算价表达式。',
    resolver_target: {
      scenario: 'shadow_tx',
      country: 'US',
      channel: 'web',
      industry: 'retail',
      user_state: 'vip',
      campaign_stage: 'flash_sale',
      selectedKey: 'presentation.product_card.fields',
      contractTab: 'provenance',
    },
    citations: [
      {
        label_en: 'SEC Release No. 34-70694 (Knight Capital)',
        label_zh: 'SEC 处罚公告 34-70694（Knight Capital）',
        url: 'https://www.sec.gov/files/litigation/admin/2013/34-70694.pdf',
      },
      {
        label_en: 'LaunchDarkly: Flag Lifecycle & Approvals',
        label_zh: 'LaunchDarkly 开关生命周期与审批',
        url: 'https://launchdarkly.com/docs/home/flags/flag-status',
      },
      {
        label_en: 'Flagsmith: Stale Flag Detection',
        label_zh: 'Flagsmith 过期开关检测',
        url: 'https://docs.flagsmith.com/managing-flags/stale-flags',
      },
      {
        label_en: 'OpenFeature OFREP Specification',
        label_zh: 'OpenFeature OFREP 规范',
        url: 'https://openfeature.dev/docs/reference/other-technologies/ofrep/',
      },
    ],
  },
  {
    id: 'multi_market_compliance',
    badge_en: 'Case 3 · Global Payment & Tax',
    badge_zh: '案例 3 · 跨国支付税务与合规',
    title_en: 'US / UK / JP / ID / DE / SG: Payments, Minor Units & Floors',
    title_zh: 'US / UK / JP / ID / DE / SG：币种精度、异步支付与法规底线',
    summary_en:
      'Cross-border checkout spans currency minor-unit divergence (JPY 0-dec; IDR Adyen 0-dec vs. Stripe 2-dec ending in 00), async settlement webhooks (ACH 4d, Konbini 3d, SEPA T+6), and tax display modes (US exclusive vs. UK 20% VAT / JP 10% / SG 9% GST / ID 11% PPN).',
    summary_zh:
      '跨国结账涵盖币种最小单位陷阱（JPY 零小数；IDR 在 Adyen 为 0 位而在 Stripe 为 2 位且末两位必须为 00）、异步到账机制（ACH 4 日、Konbini 3 日、SEPA T+6）及税费展示口径差异。',
    pitfall_en:
      'Treating localization as string translation leaks fractional minor units, ships unpaid Konbini/ACH orders on checkout.session.completed, drops VAT-inclusive notices, or lets promo flags weaken 3DS/GDPR/Tokushoho statutory floors.',
    pitfall_zh:
      '把本地化简化为文案翻译会导致金额精度错位、未付款 Konbini/ACH 订单提前履约、违规展示税前价，或让促销开关削弱 3DS / GDPR / 特定商业交易法底线。',
    engine_fix_en:
      'Splits gateway rails, statutory locked_floors (JP 3DS >= 3), additive_union disclosures (tokushoho_notice, GDPR), localized date presentation, and async orchestration stages across 4 isolated layers.',
    engine_fix_zh:
      '将支付轨道、不可降级 locked_floor（如日本 3DS >= 3）、additive_union 合规声明（特定商业交易法、GDPR）、展示格式与异步履约编排拆入四个隔离层。',
    resolver_target: {
      scenario: 'baseline',
      country: 'JP',
      channel: 'web',
      industry: 'retail',
      user_state: 'anonymous',
      campaign_stage: 'baseline',
      selectedKey: 'commerce.fraud.verification_floor',
      contractTab: 'provenance',
    },
    citations: [
      {
        label_en: 'Stripe: Currencies, Konbini, ACH & SEPA',
        label_zh: 'Stripe 文档：币种与本地异步支付',
        url: 'https://docs.stripe.com/currencies',
      },
      {
        label_en: 'Adyen: Currency Minor Units (IDR)',
        label_zh: 'Adyen 文档：币种最小单位（IDR）',
        url: 'https://docs.adyen.com/development-resources/currency-codes',
      },
      {
        label_en: 'JP Tokushoho Art. 11 & 12-6 Guide',
        label_zh: '日本特定商业交易法披露规范',
        url: 'https://cloudnine.llc/blog/tokushoho-disclosure-foreign-sellers',
      },
      {
        label_en: 'EU Consumer Rights & Directive 2023/2673',
        label_zh: '欧盟消费者撤回权与 2023/2673 指令',
        url: 'https://commercraft.com/en/returns-in-e-commerce/',
      },
    ],
  },
];

export function getIndustryCaseById(id: IndustryCaseId): IndustryCasePreset {
  const found = REAL_INDUSTRY_CASES.find((c) => c.id === id);
  if (!found) {
    throw new Error(`Unknown industry case preset: ${id}`);
  }
  return found;
}
