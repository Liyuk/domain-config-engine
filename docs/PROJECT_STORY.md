---
title: "domain-config-engine：四域逻辑耦合治理与不可变配置契约引擎"
seoTitle: "domain-config-engine：四域逻辑耦合治理与配置引擎"
description: "零运行时依赖的 Node 24 + 严格 TypeScript 四域配置治理引擎，通过不可变下游契约流水线（交易/营销/资金/分佣）、跨域资损静态门禁与无付费墙 10 状态发布流，阻断双重出血、提前打款与 200 OK 静默故障。"
primaryQuery: "四域逻辑耦合治理 配置引擎与不可变契约"
searchIntent: project
relatedQueries:
  - "交易营销资金分佣跨域耦合治理"
  - "多国家配置继承与字段级溯源"
  - "配置变更爆炸半径与 200 OK 静默故障"
  - "防止配置系统变成影子交易引擎"
createdAt: 2026-12-14
updatedAt: 2026-12-17
locale: zh-CN
translationStatus: original
status: active
repositoryUrl: https://github.com/Liyuk/domain-config-engine
draft: true
tags: [open-source, typescript, architecture, systems-design, governance, provenance, risk-management, settlement, revenue-sharing]
translationKey: 2026/12/domain-config-engine
---

做跨国家、多业务域系统时，最初几乎没有团队会立项做一个“配置引擎”。问题往往是从某个页面多了一个 `if country == UK and channel == web` 开始的：页面写一遍，交易算价写一遍，营销活动叠一层临时折扣，资金清结算和达人分佣再各写一遍规则。改一个字段时服务监控全绿、HTTP 响应 200 OK，第二天却发现**营销域发了一张 20% 平台全贴券，而分佣域还在按折前原价给达人结算 15% 佣金（双重出血）**，或者**交易域放开了 14 天极速退款与 COD，分佣域却在下单次日就把佣金打给了达人（坏账打款）**。

把之前两篇设计笔记（[《让差异停留在配置层：多业务域平台的架构设计》](/writing/2026/08/configuration-driven-multi-domain-platform/) 与 [《共享核心与本地变化：多地区系统怎样演进》](/writing/2023/03/shared-core-and-local-variation/)）里的边界判断收拢下来后，我写了这套可本地运行的四域配置治理引擎与中英双语沙盒浏览器：[domain-config-engine](https://github.com/Liyuk/domain-config-engine)。在 `v2.0.0` 中，我把整个系统从单域结账示例彻底重构为围绕 **交易（`trade`）· 营销（`marketing`）· 资金清结算（`funds`）· 分佣分账（`commission`）** 的真实 **四域逻辑耦合治理引擎**。仓库采用 Node 24 原生工具链和严格 TypeScript 编写，保持零第三方运行时依赖。

## 四域不可变流水线与四段式数据模型的架构取舍

如果只看“把不同地区的规则存下来”，一张扁平 KV 表或 JSON 配置库也能跑通。真正把多域平台拖垮的，是**一个域的策略悄悄改写了另一个域的不变量**。因此内核在四段式求值模型之上，加了一层单向不可变的 **四域契约流水线（`evaluateDomainPipeline`）**：

`作用域层级 (global → region → country → channel)` × `四层语义隔离 (Capability / BusinessPolicy / Presentation / Orchestration)` × `四种合并策略 (override / additive_union / restricted_intersect / locked_floor)` → `① TradeQuoteContract → ② MarketingPromoContract → ③ FundsSettlementContract → ④ CommissionPayoutContract`

```mermaid
flowchart TB
    Goal["Design Goal: Decouple Trade, Marketing, Funds & Commission via immutable contracts"]

    subgraph Pipeline["Immutable 4-Domain Pipeline (Integer-Cent Math)"]
        direction LR
        T["① Trade (交易域)<br/>TradeQuoteContract<br/>currency · tax basis · refund · COD cap"]
        M["② Marketing (营销域)<br/>MarketingPromoContract<br/>discount % · subsidy split · banner"]
        F["③ Funds (资金清结算域)<br/>FundsSettlementContract<br/>payment rails · 3DS floor · T+N hold"]
        C["④ Commission (分佣分账域)<br/>CommissionPayoutContract<br/>base formula · payout hold · clawback"]
        T --> M --> F --> C
    end

    subgraph Guardrails["CI Boundary & Coupling Guardrails (dce lint)"]
        direction LR
        ACL["Domain Write ACLs<br/>block cross-domain writes"]
        Coupling["3 Coupling Invariants<br/>Double Bleed · Early Payout · Clawback"]
        Gov["10-State Release & OFREP<br/>2-person sign-off · O(1) rollback"]
    end

    Goal --> Pipeline --> Guardrails
```

围绕这张结构，有几个工程决定和常见特性开关或配置中心刻意反着走：

**下游域只消费上游不可变契约，禁止修改其他域的业务事实。** 在 `src/orchestration/pipeline.ts` 中，交易域首先产出冻结的 `TradeQuoteContract`（报价币种、含税/税前口径与税额、履约状态机、退款窗、COD 上限）；营销域只读该契约计算客户折扣与平台/商家补贴分摊（`MarketingPromoContract`），绝不能改税法展示口径或资金账期；资金域读取前两者的不可变契约后收窄支付通道、校验 3DS 底线锁并计算通道费与 `T+N` 净入账现金（`FundsSettlementContract`）；分佣域读取前三者计算达人佣金与精确到整数分的**平台单笔经济账**（`net_settled_cash - tax_remittance - processing_fee - platform_promo_subsidy - creator_commission = platform_net_margin_cents`）。

**用三大跨域耦合不变量在 CI 合并前拦截资损组合。** 单看某一个域的配置往往都“合法”，组合在一起才会爆炸。`src/guardrails/linter.ts` 除了保留原有的 `DCE_CROSS_DOMAIN_WRITE`、`DCE_LOCKED_FLOOR_VIOLATION`、`Explanation Cost <= 20` 和 `DCE_SILENT_200_CONTRACT_DROP` 之外，在 `v2.0.0` 新增了三大跨域耦合不变量：
1. **`DCE_MARGIN_DOUBLE_BLEED`（双重出血）：** 当 `marketing.promo.funding_split === 'platform_100'` 且折扣 `>= 15%`，同时 `commission.base_formula === 'gross_pre_promo'`（折前分佣），或算出的 `platform_net_margin_pct < 5%` 时直接阻断。
2. **`DCE_PAYOUT_BEFORE_SETTLEMENT`（清结算前提前打款）：** 当 `commission.payout_hold_days < max(funds.settlement.hold_days, ceil(退款小时 / 24))`，或者开启 `cod` 时分佣触发器为 `order_placed`（未签收就分佣），直接阻断。
3. **`DCE_CLAWBACK_RISK_UNPROTECTED`（无追回与高风险 COD）：** 当退款窗口开启却关闭 `commission.clawback_on_refund`，或 `trade.cod.max_order_usd > 150` 且验证底线 `< 2` 时直接阻断。

**下游业务代码只拿 `RuntimeContext` 哈希与消费契约，看不到内部节点 ID。** `src/resolver/` 在入口处把 `(country, industry, channel, user_state, campaign_stage)` 一次性归一化并计算 SHA-256 `context_hash`；向领域服务输出的 `projectToDomainConsumer()` 与 `evaluateOfrepBulk()` 会把所有规则 ID 与节点层级完全剥离——产品代码绝不绑定配置树的内部节点编号。

## 三个真实行业案例如何落进这套模型

在 [`src/demo/cases.ts`](https://github.com/Liyuk/domain-config-engine/blob/main/src/demo/cases.ts) 里，依然保留了三类公开可核验的行业基准：

1. **Shopify Markets & Hydrogen 市场继承（`shopify_markets`）：** 用 `restricted_intersect` 填补子市场无法从父级加法目录反向扣减条目的缺口（`country:UK` 从欧盟白名单合法减去 `sepa` 并拦截越权 `crypto_voucher`），并用剥离节点 ID 的契约避免耦合。
2. **Knight Capital / Slack / LaunchDarkly / Flagsmith 开关失控治理（`flag_sprawl_200`）：** 通过 `owning_domain` 写权限、`ttl_or_review_date`、`Explanation Cost <= 20` 与 200-OK 静默故障守卫阻断“假配置真算价”。
3. **跨国支付、币种精度、税费与法规底线（`US / UK / JP / ID / SG`）：** 处理 `JPY` 零小数、`Konbini / COD` 异步清算账期、`UK 20% VAT / JP 10% 税込 / SG 9% GST / ID 11% PPN` 含税展示，以及 `locked_floor` 与 `additive_union` 合规披露条款。

## 四域耦合演练台、MECE 四页签双语沙盒与 GitOps PR 门禁

在 [`src/demo/dataset.ts`](https://github.com/Liyuk/domain-config-engine/blob/main/src/demo/dataset.ts) 里，我构造了一个覆盖 **5 个市场（`US / UK / JP / ID / SG`）× 3 类商品类型（`retail / digital_goods / b2b`）× 2 个端（`app / web`）× 4 大核心业务域（`trade / marketing / funds / commission`）** 的 27 键四层配置集，并在 `v2.0.0` 将浏览器首页 Tab 1（`?tab=overview`）重构为 **四域逻辑耦合治理演练台（4-Domain Coupling Workbench）**（支持 `?lang=zh|en` 与右上角 `中文 / EN` 一键切换）：

- **左侧控制面板与 4 个“故意制造跨域耦合事故”按钮：** 随时切换 `US / UK / JP / SG / ID`、`Web / iOS App`、`标准订单 / 大促满减 + 达人分佣 / COD 高风险履约` 与 `$100 / $250 / $500`；点击“营销越权改资金账期”“平台全贴20%券 × 折前分佣（双重出血）”“14天退款/COD × 分佣T+1提前打款（坏账打款）”或“关闭退款追回 + 绕过英国 3DS 底线”，立即触发内联 **CI PR 门禁拦截框** 与“一键恢复安全配置”。
- **右侧四域不可变契约流水线 + 实时单笔经济账：** 联动展示 `① 交易 Trade → ② 营销 Marketing → ③ 资金 Funds → ④ 分佣 Commission` 的整数分计算结果与 `Owns / Reads / Forbidden` 边界，并在底部用**平台实时单笔经济账进度条**直观标出毛利挤压或提前打款红线。
- **底部职责边界矩阵与四层覆盖链路：** 给出四域职责对照表、`1 行 evaluateDomainPipeline(...)` SDK 调用与四层覆盖瀑布流。

![Tab 1 英文首页：四域逻辑耦合治理演练台、不可变流水线卡片与实时平台单笔经济账](./screenshots/hero.png)

![Tab 1 中文首页：点击“平台全贴20%券 × 折前分佣（双重出血）”即时触发 DCE_MARGIN_DOUBLE_BLEED 拦截与红色单笔经济账警报](./screenshots/hero-zh.png)
*Tab 1（`?tab=overview`）直接暴露多业务域之间最容易互相改坏的四条资损链路，并在上线前用 CI 门禁拦住危险配置 PR。*

![Tab 2 配置矩阵与覆盖明细：展示 27 个四域配置键及英国 Web 端通过 restricted_intersect 从欧盟白名单扣减 SEPA](./screenshots/explorer.png)
*Tab 2（`?tab=explorer`）聚焦单个运行时上下文的 27 键四层快照，支持按 `trade / marketing / funds / commission` 过滤，并可切换查看 `Domain Consumer DTO` 与 `OFREP v1 Flag`。*

![Tab 3 CI 护栏与跨域规则：在 30 单元爆炸矩阵上拦截双重出血配置并输出诊断报告](./screenshots/guardrails.png)
*Tab 3（`?tab=guardrails`）把“30 单元爆炸半径矩阵 Diff”和“CI 护栏诊断（`dce lint`）”合并到同一工作台，支持加载双重出血、提前打款、关闭追回等故障预设及实时编辑规则，并可通过顶栏“复制 PR 门禁配置”一键接入 [`examples/github-action/dce-lint.yml`](https://github.com/Liyuk/domain-config-engine/blob/main/examples/github-action/dce-lint.yml)。*

在 Tab 4（`?tab=release`）与 `dce release` 命令中，高风险变更必须完整走过 `Draft -> Validating -> PendingReview -> Scheduled -> Canary -> Active`（加上 `Deprecated / Archived / Rejected / RolledBack` 共 10 个状态）。AI Agent 通过 `--mcp` 或 `actor.type === 'agent'` 只能提交停留在 `Draft` 状态的提案，试图直接批复会立刻抛出 `AGENT_APPROVAL_FORBIDDEN`；`money / safety / privacy` 级变更必须由 `domain_owner` 与另一位不同身分的 `regional_lead` 双人签字才能排期，并在 Canary 期监控 `silent_200_price_drops` 实现毫秒级快照回滚。

## 当前状态与实际限制

项目目前为 `v2.0.0`（`active` 状态），已通过全部严格 `tsc --noEmit` 检查、34 项 `node --test` 单元测试与 CLI/MCP/GitOps 集成测试（包括四域流水线整数分计算、三大跨域耦合不变量与旧 `commerce.*` 兼容校验），以及 headless Chromium 在 1440×900 视口下覆盖 5 国切换、Web/iOS、3 类业务场景、3 档订单金额、4 项跨域耦合故障注入与一键恢复、四页签与单行顶栏零报错、零横向溢出的交互回归验证。

不过从真实生产落地来看，这个版本有几处刻意保留的工程限制，使用前需要看清：

1. **内存快照模型，未内置分布式持久化后端：** 当前发布历史与快照存放在进程内内存与本地 JSON 导出中，尚未提供 PostgreSQL 乐观锁表结构或 etcd/Redis 分布监听适配器；接入真实控制面时需要把 `ReleaseGovernanceEngine` 的快照存储替换成持久化事务表。
2. **静态 TypeScript Schema 注册，暂不支持热加载外部 DSL：** 四个隔离层的 Schema 契约当前在代码构建期通过 `LayerRegistry` 注册校验，还没有提供跨进程的远端 Schema 热加载中心或 Wasm 插件沙盒。
3. **Canary 指标与 MCP 工具面保持克制：** 灰度和静默 200 故障回滚接口接受结构化的指标快照参数（`CanaryMetrics`），未内置 Prometheus 或 OpenTelemetry 拉取守护进程；内置 MCP 服务器也故意保持在只读诊断与 `Draft` 提案提交范围内。

以下几类工作，`domain-config-engine` 刻意不做：

- 它不是通用的二进制特性开关控制台或主干 Kill Switch 工具，单国家、单域的小团队直接用轻量开关或本地强类型配置文件会更顺手。
- 它不是全链路实验统计平台，不负责贝叶斯/CUPED 显著性检验、用户分层归因或会话回放。
- 它不是微服务配置热推送总线或机密凭据库，不取代 Nacos、Apollo 或 Vault 来做几千个 JVM 实例的连接保活与密钥托管。
- 它也不是完整的订单或账务主数据中心，自身不保存订单流水或结算总账，只治理交易、营销、资金与分佣四个业务域在上下文变化时的契约边界与耦合不变量。

