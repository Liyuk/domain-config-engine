# domain-config-engine

**让交易、营销、资金清结算与分佣分账各守边界 — 下游只消费不可变契约，并在上线前用 CI 门禁拦住跨域资损。**

零第三方运行时依赖的 **Node 24 + 严格 TypeScript** 四域逻辑耦合治理引擎与中英双语演练台（`交易 trade · 营销 marketing · 资金 funds · 分佣 commission`，覆盖 `US / UK / JP / SG / ID` × `Web / iOS App`）：提供四域不可变契约流水线、整数分 Unit Economics 瀑布流、CI 跨域资损门禁、30 场景爆炸半径对比、10 态灰度回滚与 OpenFeature/OFREP 导出。

[![CI](https://github.com/Liyuk/domain-config-engine/actions/workflows/ci.yml/badge.svg)](https://github.com/Liyuk/domain-config-engine/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-0f766e.svg)](LICENSE)
[![Node 24](https://img.shields.io/badge/Node-24.18.0-339933.svg)](.node-version)

[四域逻辑耦合治理演练台 (中文)](https://liyuk.github.io/domain-config-engine/?tab=overview&lang=zh) · [4-Domain Coupling Workbench (EN)](https://liyuk.github.io/domain-config-engine/?tab=overview&lang=en) · [English README](README.md) · [竞品对比与差异化分析](docs/COMPETITIVE_LANDSCAPE.md) · [项目工程复盘](docs/PROJECT_STORY.md)

---

## 为什么要做这个引擎

跨国家、多业务域的商业平台很少因为“没有配置数据库”而失控，真正造成线上资损的原因是：**交易（`trade`）、营销（`marketing`）、资金清结算（`funds`）与分佣分账（`commission`）的逻辑在配置与代码里互相渗透**：

- 营销域发了一张 20% 平台全额补贴券（`platform_100`），分佣域却仍按折前原价（`gross_pre_promo`）给达人结算 15% 佣金——**平台双重出血**。
- 交易域开启了 14 天极速退款或印尼 COD 货到付款，分佣域却按 `order_placed` 且 `T+1` 提前给达人打款——**坏账提前打款**。
- 营销 PR 直接越权篡改 `funds.settlement.hold_days`，或者实验关闭 `clawback_on_refund` 并绕过英国 `3DS` 验证底线——**跨域越权与风控失守**。

`domain-config-engine`（`v2.0.0`）基于 **Node 24 + 严格 TypeScript** 实现，保持 **零运行时依赖**：

1. **四域不可变契约流水线（`evaluateDomainPipeline`）：** 严格按 `① 交易 Trade (TradeQuoteContract) → ② 营销 Marketing (MarketingPromoContract) → ③ 资金 Funds (FundsSettlementContract) → ④ 分佣 Commission (CommissionPayoutContract)` 单向求值，使用**整数分计算**并实时输出平台净毛利瀑布流（`net_settled_cash - tax_remittance - processing_fee - platform_promo_subsidy - creator_commission = platform_net_margin_cents`）。
2. **三大跨域耦合不变量门禁（`dce lint`）：** 在 CI 合并前自动拦截 `DCE_CROSS_DOMAIN_WRITE`（跨域越权写入）、`DCE_MARGIN_DOUBLE_BLEED`（双重出血）、`DCE_PAYOUT_BEFORE_SETTLEMENT`（清结算前提前打款）、`DCE_CLAWBACK_RISK_UNPROTECTED`（无追回/高 COD 低 KYC）、`DCE_LOCKED_FLOOR_VIOLATION`、`DCE_STATUTORY_TAX_DISPLAY`、`DCE_SHADOW_TRANSACTION` 与 `DCE_SILENT_200_CONTRACT_DROP`。
3. **子市场既可依法缩减通道，又锁死安全底线：** `restricted_intersect` 允许 `UK` 从欧盟支付池合法减去 `SEPA` 并拦截越权的 `crypto_voucher`；`locked_floor` 保证促销活动永远无法把 3DS/KYC 门槛降到底线以下。

![domain-config-engine v2.0.0 中文四域逻辑耦合演练台与 CI PR 拦截提示](docs/screenshots/hero-zh.webp)

---

## 四域归属边界与四段式数据模型

每次配置查询按确定的三维契约求值：

`作用域层级 (global → region → country → channel)` × `四层语义隔离 (Capability / BusinessPolicy / Presentation / Orchestration)` × `四种合并策略 (override / additive_union / restricted_intersect / locked_floor)` → `四域不可变流水线 + 溯源瀑布流 + Domain Consumer DTO`

| 业务域 | 归属事实 (Owns) | 只读输入 (Reads) | 禁止写入 (Forbidden) |
|---|---|---|---|
| **① `trade`（交易域）** | 报价币种、法定含税/税前口径与税率、履约状态机（`online_preauth` / `cod_delivery_confirm`）、退款窗口、COD 上限 | 不可变 `RuntimeContext` | 营销补贴分摊、资金 T+N 账期、达人分佣口径 |
| **② `marketing`（营销域）** | 折扣比例、券叠加开关、补贴分摊（`platform_100` / `merchant_50_50` / `merchant_100`）、活动横幅 | `TradeQuoteContract` | 法定税费口径、`funds.settlement.*`、分佣基数公式 |
| **③ `funds`（资金清结算域）** | 支付通道交集、3DS/KYC `locked_floor`、通道费率 bps、`T+N` 资金账期、净入账现金 | `TradeQuoteContract` + `MarketingPromoContract` | 满减叠加规则、达人分佣比例、退款时长 |
| **④ `commission`（分佣分账域）** | 分佣基数公式（`net_after_promo_and_tax` vs `gross_pre_promo`）、达人费率、打款账期与触发条件、`clawback_on_refund` | 上游 `Trade` + `Marketing` + `Funds` 契约 | 修改税费基数、营销出资比例或 3DS 底线 |

---

## 核心工程能力与四页签工作台

### 1. 四层隔离 Schema 注册表与域权限 ACL（`src/layers/registry.ts`）
每个配置键强制声明 `owning_domain`（`trade | marketing | funds | commission | operations | content`，并兼容旧 `commerce.*`）、`layer`（`capability | business_policy | presentation | orchestration`）、`merge_strategy`、`ttl_or_review_date`、`owner` 以及 `blast_radius`：
- `capability` 层只允许 `boolean` 能力开关；
- `orchestration` 层只允许有界 `stage_list` 编排阶段（`orchestration.order.stages`）；
- `presentation` 层严禁出现算价、库存或结算公式键；
- 域写权限 ACL（`assertDomainWriteAccess`）物理拦截跨领域越权写入（如 `marketing` 修改 `funds.settlement.hold_days`）。

### 2. 单遍多维继承 + 四域不可变流水线（`src/resolver/`, `src/orchestration/pipeline.ts`）
请求在入口处被**一次性**解析为不可变的 SHA-256 `RuntimeContext`，单遍归并后执行 `evaluateDomainPipeline(registry, rules, context, orderGrossUsd)`，输出零节点 ID 泄漏的不可变契约与精确到分的平台净毛利。

![Tab 2 配置矩阵与覆盖明细：展示四域配置键及英国通过 restricted_intersect 从欧盟白名单减去 SEPA](docs/screenshots/explorer.webp)

### 3. 静态边界与跨域耦合检查器（`src/guardrails/linter.ts`, `src/diff/blast-radius.ts`）
- **三大跨域耦合不变量：**
  - `DCE_MARGIN_DOUBLE_BLEED`：平台全贴（`platform_100`）且折扣 ≥ 15% 时若分佣按折前 `gross_pre_promo` 计算，或平台净毛利率 `< 5%`，直接拦截。
  - `DCE_PAYOUT_BEFORE_SETTLEMENT`：分佣打款账期早于 `max(资金清算账期, ceil(退款小时/24))`，或支持 COD 时分佣按 `order_placed` 提前打款，直接拦截。
  - `DCE_CLAWBACK_RISK_UNPROTECTED`：开启退款窗却关闭 `clawback_on_refund`，或 COD 上限 `> $150` 时风控底线 `< 2`，直接拦截。
- **向下兼容：** 同时支持新四域 Schema 与旧 `commerce.*` 规则文件的严格校验。
- **规则复杂度门禁（上限 = 20）、200-OK 静默故障拦截与 30 单元矩阵对比、共享核心晋升检测（`dce promote`）。**

![Tab 3 CI 护栏与跨域规则：在 30 单元爆炸矩阵上拦截 DCE_MARGIN_DOUBLE_BLEED](docs/screenshots/guardrails.webp)

### 4. 无付费墙 10 状态发布治理与 OpenFeature/OFREP 桥接（`src/release/`, `src/adapters/ofrep.ts`）
- 原生内置完整的 **10 状态治理机**：`Draft → Validating → PendingReview → Scheduled → Canary → Active → Deprecated → Archived`（含 `Rejected` 与 `RolledBack`）。
- **双人独立审批门控** + **AI Agent 仅可读与提 Draft（`AGENT_APPROVAL_FORBIDDEN`）** + **灰度 200-OK 熔断 O(1) 回滚** + **OFREP v1 导出**。

### 5. 中英双语四页签工作台（`docs/index.html`）
通过 `?lang=zh|en` 或右上角 `中文 / EN` 一键切换，并内置 **复制 PR 门禁配置** 弹窗：
1. **`?tab=overview` · 四域耦合治理演练台**：切换 `US / UK / JP / SG / ID`、`Web / iOS App`、`标准订单 / 大促满减 + 达人分佣 / COD 高风险履约` 与 `$100 / $250 / $500`；实时预览 **交易 → 营销 → 资金 → 分佣** 契约卡片与**平台单笔经济账进度条**；点击 4 个**“故意制造跨域耦合事故”**按钮触发 CI PR 门禁拦截与一键恢复；底部展示域职责边界矩阵与四层配置覆盖链路。
2. **`?tab=explorer` · 配置矩阵与覆盖明细**：27 个强类型四域配置键、逐层覆盖明细、`业务域消费 DTO` 与 `OFREP v1` 检查器。
3. **`?tab=guardrails` · CI 护栏与跨域规则**：在线规则编辑器、双重出血/提前打款/无追回等故障预设、30 单元爆炸半径矩阵与复杂度评分。
4. **`?tab=release` · 灰度发布与回滚审计**：10 状态发布流转、双人签批、AI Agent 拦截验证、Canary 熔断回滚与实时 OFREP 导出。

---

## GitOps PR 门禁与快速开始

需要 **Node `24.18.0`**（见 `.node-version`）。

```bash
git clone https://github.com/Liyuk/domain-config-engine.git
cd domain-config-engine
npm ci

# 类型检查、编译并运行全部 34 项单元/CLI/MCP 测试
npm run typecheck
npm test

# 构建中英双语独立静态演练台到 docs/index.html
npm run build:demo

# 严格校验四域规则文件（0 错误 0 警告）
node bin/dce.mjs lint --file examples/github-action/sample-rules.json --strict

# 零安装 CI 直接调用
npx --yes --package=domain-config-engine@^2.0.0 dce lint --file config/domain-rules.json --strict
```

### 常用 CLI 命令（`bin/dce.mjs`）

```bash
node bin/dce.mjs resolve --country UK --channel web --contract trade
node bin/dce.mjs resolve --country UK --channel web --key funds.payment.allowed_methods --explain
node bin/dce.mjs lint --scenario double_bleed
node bin/dce.mjs lint --scenario payout_before_settlement
node bin/dce.mjs diff --scenario silent_200
node bin/dce.mjs promote --key trade.refund.auto_approve_window_hours
node bin/dce.mjs release --scenario uk_bnpl_rollout --canary-fail
node bin/dce.mjs ofrep-export --country JP --channel app
node bin/dce.mjs --mcp
```

---

## 贡献指南、安全策略与开源协议

- **贡献指南：** 请阅读 [CONTRIBUTING.md](CONTRIBUTING.md) 与 [`AGENTS.md`](AGENTS.md)。
- **安全策略：** 请通过 [SECURITY.md](SECURITY.md) 私密报告安全问题。
- **开源协议：** MIT © 2026 Liyuk，详见 [LICENSE](LICENSE)。
