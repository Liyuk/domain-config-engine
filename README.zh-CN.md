# domain-config-engine

**四层隔离的多业务域配置引擎：单遍多维市场继承与字段级溯源、静态“影子交易”边界检查、无付费墙 10 状态发布治理、OpenFeature/OFREP 导出与中英双语 MECE 四页签浏览器。**

[![CI](https://github.com/Liyuk/domain-config-engine/actions/workflows/ci.yml/badge.svg)](https://github.com/Liyuk/domain-config-engine/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-0f766e.svg)](LICENSE)
[![Node 24](https://img.shields.io/badge/Node-24.18.0-339933.svg)](.node-version)

[在线四页签交互浏览器 (中文)](https://liyuk.github.io/domain-config-engine/?tab=overview&lang=zh) · [Live Interactive Explorer (EN)](https://liyuk.github.io/domain-config-engine/?tab=overview&lang=en) · [English README](README.md) · [竞品对比与差异化分析](docs/COMPETITIVE_LANDSCAPE.md) · [项目工程复盘](docs/PROJECT_STORY.md)

---

## 为什么要做这个引擎

多国家、多行业、多业务域系统很少因为“没有配置数据库”而失控，真正出问题的原因是：**同一个 `country`、`channel`、`industry` 或 `user_state` 条件，会在页面、搜索、交易和增长系统里各自被重新解释一遍**，久而久之规则悄悄分叉，任何一次 JSON 改动的爆炸半径都无法评估。

`domain-config-engine` 基于 **Node 24 + 严格 TypeScript** 实现，保持 **零运行时依赖** 与 **中英双语单文件独立交互浏览器**：

1. **扁平开关表把四类不同责任混为一谈。** 通用特性开关平台把 UI 角标显隐、国家支付方式限制、反欺诈校验底线和跨领域编排顺序全部塞进同一种 KV/JSON 对象里。
2. **子市场既需要“从父级缩减”，也需要“锁死安全底线”。** Shopify Markets 证明了市场上下文与领域事实分离的价值，但它公开文档明确指出子市场无法从父级加法目录中反向删减，并弃用了脆弱的 `market.id`/`handle`；而通用特性开关工具既没有字段级合并策略，也没有逐行溯源。
3. **糟糕的配置往往带来“HTTP 200 OK 静默业务故障”。** 展示配置里少配了一个 `price` 字段，接口依然返回 200 OK，但页面价格悄悄消失；而主流开源开关工具又普遍把多人审批、RBAC 和保护性发布门控锁在 `$75/席位/月` 或 `$250+/月` 付费版里。

![domain-config-engine v1.2.0 中文首页：30 秒四段式数据模型与真实行业案例](docs/screenshots/hero-zh.webp)

---

## 四段式数据模型与三个真实行业案例

每次配置查询按确定的三维契约求值：

`作用域层级 (global → region → country → channel)` × `四层语义隔离 (Capability / BusinessPolicy / Presentation / Orchestration)` × `四种合并策略 (override / additive_union / restricted_intersect / locked_floor)` → `解析结果 + 溯源瀑布流 + Product Contract DTO`

| 真实行业案例 | 公开故障 / 架构约束 | `domain-config-engine` 的工程解法 |
|---|---|---|
| **1. Shopify Markets & Hydrogen** | 子市场无法从父级加法目录中扣减条目；硬编码 `market.id`/`handle` 在引入嵌套子市场后静默失效（2025-04 弃用，2027-01 移除）。 | `restricted_intersect` 允许 `country:UK` 从欧盟支付白名单合法减去 `sepa` 并拦截越权的 `crypto_voucher`；`projectToDomainConsumer()` 彻底剥离内部规则与节点 ID。 |
| **2. Knight Capital / Slack / LaunchDarkly / Flagsmith** | 复用 2003 年遗留开关位导致 45 分钟亏损 `$440M–$460M`（Knight Capital）；回滚布尔开关残留 HAProxy 状态导致 6 小时故障（Slack）；无主开关引发 200-OK 静默故障。 | 强制要求 `owning_domain` 写权限与 `ttl_or_review_date`，执行 `Explanation Cost <= 20` 门禁，并在灰度前拦截丢掉 `price`/`currency` 的配置（`DCE_SILENT_200_CONTRACT_DROP`）。 |
| **3. 跨国支付、税费与合规（`US / UK / JP / ID / DE / SG`）** | `JPY` 零小数与 `IDR` 跨 PSP 精度陷阱（Adyen 0 位 vs Stripe 2 位末位 00）；异步到账（`ACH` 4 天、`Konbini` 3 天、`SEPA` T+6）；税前与含税口径及 `Tokushoho` / `GDPR`。 | 分离支付轨道（`Capability`/`Policy`）、不可降级 `locked_floor`（如日本 `3DS >= 3`）、`additive_union` 合规条款、本地化展示格式与异步履约编排阶段。 |

---

## 核心工程能力与 MECE 四页签浏览器

### 1. 四层隔离 Schema 注册表与域权限 ACL（`src/layers/registry.ts`）
每个配置键强制声明 `owning_domain`（`commerce | search | growth | operations | content`）、`layer`（`capability | business_policy | presentation | orchestration`）、`merge_strategy`、`ttl_or_review_date`、`owner` 以及 `blast_radius`（`money | entitlement | safety | privacy | high_traffic | cosmetic`）：
- `capability` 层只允许 `boolean` 能力开关；
- `orchestration` 层只允许有界 `stage_list` 编排阶段；
- `presentation` 层严禁出现算价、库存或结算公式键；
- 域写权限 ACL（`assertDomainWriteAccess`）物理拦截跨领域越权写入（如 `growth` 修改 `commerce.*` 规则）。

### 2. 单遍多维继承引擎与字段级溯源（`src/resolver/`）
请求在入口处被**一次性**解析为不可变的 SHA-256 `RuntimeContext`，随后沿 `default -> global -> region (na/apac/eu) -> country (US/UK/JP/ID/SG) -> channel (app/web)` 单遍确定性归并，输出完整 `sourceProvenance` 与零节点 ID 泄漏的消费契约。

![Tab 2 单次解析与溯源瀑布流：展示英国 Web 端通过 restricted_intersect 从欧盟白名单减去 SEPA](docs/screenshots/explorer-provenance.webp)

### 3. 静态“影子交易”边界检查与爆炸半径矩阵（`src/guardrails/`, `src/diff/`）
- **解释成本评分器（阈值 = 20）：** 拦截混入配置的条件算价代码，按差异分流原则建议重构去向（`Plugin` / `Domain Model` / `Protocol`）。
- **HTTP 200-OK 静默故障门禁与 30 单元矩阵对比：** 在 `(市场 × 行业 × 端)` 全矩阵上仿真对比，提前拦截缺失 `price` / `currency` 或导致支付渠道为空集的变更。
- **共享核心晋升检测（`dce promote`）：** 自动识别在 `>= 3` 个市场重复出现且取值一致的区域例外并晋升至 `global` 全局核心。

![Tab 3 边界护栏与爆炸半径矩阵：提前拦截 Web 全端 15 个单元的 200 OK 静默丢价故障](docs/screenshots/guardrails-diff.webp)

### 4. 无付费墙 10 状态发布治理与 OpenFeature/OFREP 桥接（`src/release/`, `src/adapters/ofrep.ts`）
- 原生内置完整的 **10 状态治理机**：`Draft → Validating → PendingReview → Scheduled → Canary → Active → Deprecated → Archived`（含 `Rejected` 与 `RolledBack`）。
- **双人独立审批门控：** 高风险变更强制要求 `domain_owner` 与 `regional_lead` 两人独立签批；`--mcp` / `agent` 仅可读取与提交 `Draft` 提案（`AGENT_APPROVAL_FORBIDDEN`）。
- **灰度静默故障保护与 O(1) 确定性回滚：** 越界即毫秒级切回上一个不可变 `snapshot_hash`，并支持导出标准 OFREP v1 JSON。

### 5. MECE 四页签中英双语浏览器（`docs/index.html`）
采用 GitOps 策略与契约规范视觉风格（`#F6F8FA` 差异对比画布、`#312E81` 深靛蓝顶栏与页签强调、`#4F46E5` 策略差异高亮），通过 `?lang=zh|en` 或右上角 `中文 / EN` 一键切换，并内置 **复制 PR 门禁配置** 弹窗：
1. **`?tab=overview` · 数据模型与真实案例**：四段式 SVG 架构图、30 秒英国结账交互推演、3 个带一手来源与“一键载入解析器”按钮的真实行业案例。
2. **`?tab=explorer` · 单次解析与溯源瀑布**：单上下文四层快照、逐层合并溯源瀑布流、`Product Contract DTO` 与 `OFREP v1` 检查器。
3. **`?tab=guardrails` · 边界护栏与爆炸半径**：合并规则在线编辑器、30 单元 `(市场 × 行业 × 端)` 爆炸矩阵对比（含 `-` / `+` 结构化差异卡片）、静态边界诊断、解释成本评分与共享核心晋升。
4. **`?tab=release` · 10 态灰度与回滚**：10 状态发布流转、双人签批、AI Agent 拦截验证、Canary 静默丢价熔断回滚与实时 OFREP 导出。

---

## GitOps PR 门禁工作流（`examples/github-action/dce-lint.yml`）

将 [`examples/github-action/dce-lint.yml`](examples/github-action/dce-lint.yml) 复制到业务仓库的 `.github/workflows/dce-lint.yml`（也可在交互浏览器右上角点击 **复制 PR 门禁配置** 一键复制），即可在 PR 合并前自动校验四层隔离、域写权限 ACL、`Explanation Cost <= 20` 与 200-OK 静默丢价风险：

```bash
# 对配置规则集执行严格模式静态边界检查与 200-OK 静默故障校验
npx dce lint --file examples/github-action/sample-rules.json --strict

# 合并前仿真 30 单元（市场 × 行业 × 端）爆炸半径矩阵对比
npx dce diff --patch examples/github-action/sample-rules.json --json

# 零预装 CI 直接调用
npx --yes --package=domain-config-engine@^1.2.0 dce lint --file config/domain-rules.json --strict
```

---

## 快速开始

需要 **Node `24.18.0`**（见 `.node-version`）。

```bash
git clone https://github.com/Liyuk/domain-config-engine.git
cd domain-config-engine
npm ci

# 类型检查、编译并运行全部 27 项单元/CLI/MCP 测试
npm run typecheck
npm test

# 构建中英双语独立静态浏览器到 docs/index.html
npm run build:demo
```

### 常用 CLI 命令（`bin/dce.mjs`）

```bash
# 解析英国 Web 端四层配置，并导出剥离内部节点 ID 的交易域消费契约 DTO
node bin/dce.mjs resolve --country UK --channel web --contract commerce

# 查看单个键值的完整继承溯源瀑布流
node bin/dce.mjs resolve --country UK --channel web --key commerce.payment.allowed_methods --explain

# 运行基线校验、规则文件严格校验或“影子交易”故障注入校验
node bin/dce.mjs lint --scenario baseline
node bin/dce.mjs lint --file examples/github-action/sample-rules.json --strict
node bin/dce.mjs lint --scenario shadow_tx

# 计算“200 OK 静默丢价”在 30 个上下文单元上的爆炸半径对比
node bin/dce.mjs diff --scenario silent_200

# 检测并晋升在 >=3 个市场稳定重复的区域例外
node bin/dce.mjs promote
node bin/dce.mjs promote --key commerce.refund.auto_approve_window_hours

# 走通 10 状态治理机（或触发 Canary 200 OK 静默故障自动回滚）
node bin/dce.mjs release --scenario uk_bnpl_rollout
node bin/dce.mjs release --scenario uk_bnpl_rollout --canary-fail

# 导出 OpenFeature / OFREP v1 评估 JSON
node bin/dce.mjs ofrep-export --country JP --channel app

# 启动只读 + 仅 Draft 提案模式的 MCP stdio 服务
node bin/dce.mjs --mcp
```

---

## 明确的非适用场景（Who Should NOT Use This）

1. **只需布尔发布开关或主干 Kill Switch：** 请直接用 **Flipt**、**Flagsmith**、**GO Feature Flag** 或 **ConfigCat**。
2. **需要全链路贝叶斯/CUPED A/B 统计与会话回放：** 请用 **GrowthBook** 或 **Statsig**。
3. **纯 RBAC/ABAC 鉴权或基础设施 YAML/Terraform 校验：** 请用 **OPA** / **Cedar** 或 **CUE**。
4. **Java/Spring 微服务注册发现与高吞吐 JVM 热推送：** 请用 **Nacos** 或 **Apollo**。
5. **标准 Shopify 独立站且没有自建搜索、内容和增长服务：** 直接使用 **Shopify Markets + Hydrogen** 即可。
6. **单国家、单端早期 MVP：** 在相同模式稳定出现在 `>= 3` 个场景之前，保持简单的本地强类型配置即可，切忌第一天就上多层配置中台。

---

## 贡献指南、安全策略与开源协议

- **贡献指南：** 请阅读 [CONTRIBUTING.md](CONTRIBUTING.md) 与 [`AGENTS.md`](AGENTS.md) 中的架构不变量与本地验证清单。
- **安全策略：** 若发现权限 ACL、`locked_floor`、Agent 审批隔离或 XSS 问题，请通过 [SECURITY.md](SECURITY.md) 私密报告。
- **开源协议：** MIT © 2026 Liyuk，详见 [LICENSE](LICENSE)。
