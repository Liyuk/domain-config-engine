# domain-config-engine

**四层隔离的多业务域配置引擎：单遍多维市场继承与字段级溯源、静态“影子交易”边界检查、无付费墙 10 状态发布治理与 OpenFeature/OFREP 导出。**

[![CI](https://github.com/Liyuk/domain-config-engine/actions/workflows/ci.yml/badge.svg)](https://github.com/Liyuk/domain-config-engine/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-0f766e.svg)](LICENSE)
[![Node 24](https://img.shields.io/badge/Node-24.18.0-339933.svg)](.node-version)

[在线四页签交互浏览器 (Seed = 20261214)](https://liyuk.github.io/domain-config-engine/) · [English README](README.md) · [竞品对比与差异化分析](docs/COMPETITIVE_LANDSCAPE.md) · [项目工程复盘草稿](docs/PROJECT_STORY.md)

---

## 为什么要做这个引擎

多国家、多行业、多业务域系统很少因为“没有配置数据库”而失控，真正出问题的原因是：**同一个 `country`、`channel`、`industry` 或 `user_state` 条件，会在页面、搜索、交易和增长系统里各自被重新解释一遍**，久而久之规则悄悄分叉，任何一次 JSON 改动的爆炸半径都无法评估。

`domain-config-engine` 基于 **Node 24 + 严格 TypeScript** 实现，保持 **零运行时依赖** 与 **零外部 CDN 的单文件交互浏览器**：

1. **扁平开关表把四类不同责任混为一谈。** 通用特性开关平台把 UI 角标显隐、国家支付方式限制、反欺诈校验底线和跨领域编排顺序全部塞进同一种 KV/JSON 对象里。
2. **子市场既需要“从父级缩减”，也需要“锁死安全底线”。** Shopify Markets 证明了市场上下文与领域事实分离的价值，但它公开文档明确指出子市场无法从父级加法目录中反向删减；而通用特性开关工具既没有字段级合并策略，也没有逐行溯源。
3. **糟糕的配置往往带来“HTTP 200 OK 静默业务故障”。** 展示配置里少配了一个 `price` 字段，接口依然返回 200 OK，但页面价格悄悄消失；而主流开源开关工具又普遍把多人审批、RBAC 和保护性发布门控锁在 `$75/席位/月` 或 `$250+/月` 付费版里。

![domain-config-engine 四层配置与溯源瀑布流看板](docs/screenshots/hero.webp)

---

## 五项核心工程能力

### 1. 四层隔离 Schema 注册表与域权限 ACL（`src/layers/registry.ts`）
每个配置键强制声明 `owning_domain`（`commerce | search | growth | operations | content`）、`layer`（`capability | business_policy | presentation | orchestration`）、`merge_strategy`、`ttl_or_review_date`、`owner` 以及 `blast_radius`（`money | entitlement | safety | privacy | high_traffic | cosmetic`）：
- `capability` 层只允许 `boolean` 能力开关；
- `orchestration` 层只允许有界 `stage_list` 编排阶段；
- `presentation` 层严禁出现算价、库存或结算公式键；
- 域写权限 ACL（`assertDomainWriteAccess`）物理拦截跨领域越权写入（如 `growth` 修改 `commerce.*` 规则）。

### 2. 单遍多维继承引擎与字段级溯源（`src/resolver/`）
请求在入口处被**一次性**解析为不可变的 SHA-256 `RuntimeContext`（`region · country · industry · channel · user_state · campaign_stage`），随后沿 `default -> global -> region (na/apac/eu) -> country (US/UK/JP/ID/SG) -> channel (app/web)` 单遍确定性归并，支持四种显式策略：
- **`override`**：最具体匹配节点覆盖（币种、税费展示口径等）。
- **`additive_union`**：子级向父级累加（合规声明、隐私条款叠层累加）。
- **`restricted_intersect`**：子市场只能对父级白名单做**交集缩减**（直接解决 Shopify Markets 子市场无法从父级扣减的缺口，例如 `UK` 从 `EU` 支付方式里减去 `sepa`），并**拦截未经授权的扩权项**。
- **`locked_floor`**：全局合规/风控底线（例如 `commerce.fraud.verification_floor = 2`），子市场可加严（`JP = 3`），但严禁削弱。

所有解析单元返回完整的 `sourceProvenance`（`winning_scope`、`merge_trace`、`shadowed_values`、`lock_reason`、`blocked_additions`），而 `projectToDomainConsumer()` 会剥离所有内部节点 ID，让业务代码绝不耦合脆弱的市场节点标识。

### 3. 静态“影子交易”边界检查器与共享核心晋升检测（`src/guardrails/linter.ts`）
- **解释成本评分器（阈值 = 20）：** 结合条件嵌套深度、跨域引用、耦合字段数、表达式运算和外部状态依赖计算解释成本，超过阈值自动拒绝，并按差异分流树给出改造去向（`Plugin` / `Domain Model` / `Protocol`）。
- **HTTP 200-OK 静默故障门禁：** 在全量 `(市场 × 行业 × 端)` 矩阵上仿真，拦截未声明回退契约却删掉 `price` / `currency` 的展示配置、把支付渠道交集缩成空集的规则，以及绕过 `policy_eval` 的编排异常。
- **共享核心晋升检测（`dce promote`）：** 自动识别在 `>= 3` 个市场重复出现且取值一致的区域例外（如 `US/UK/SG` 同设 24 小时自动退款窗），提示并一键晋升至 `global` 共享核心。

![爆炸半径矩阵对比视图：提前拦截 Web 全端 15 个单元的 200 OK 静默丢价故障](docs/screenshots/blast-radius-diff.webp)

![静态边界检查器：拦截解释成本 48/20 的影子交易公式并识别三地区共享核心晋升候选](docs/screenshots/boundary-linter.webp)

### 4. 无付费墙 10 状态发布治理与 OpenFeature/OFREP 桥接（`src/release/`, `src/adapters/ofrep.ts`）
- 核心包原生内置完整的 **10 状态治理机**：`Draft → Validating → PendingReview → Scheduled → Canary → Active → Deprecated → Archived`（含 `Rejected` 与 `RolledBack`）。
- **双人独立审批门控：** 高风险/关键变更（`money | entitlement | safety | privacy | high_traffic`）强制要求 `domain_owner` 与 `regional_lead` 两人独立签批（`domain_owner !== regional_lead`）。
- **AI Agent 只读 + 仅提案边界：** `--mcp` 或 `actor.type === 'agent'` 仅允许读取溯源、运行 lint/diff 并提交 `Draft` 提案，严禁自主审批或推向 `Active`（`AGENT_APPROVAL_FORBIDDEN`）。
- **灰度静默故障保护与 O(1) 确定性回滚：** Canary 持续检查 `http_5xx_rate`、`silent_200_price_drops`、`attribution_drop_pct` 与 `entitlement_mismatches`，越界即毫秒级切回上一个不可变 `snapshot_hash`。
- **OpenFeature / OFREP v1 导出：** 直接编译输出零厂商锁定的标准 OFREP 评估包。

---

## 快速开始

需要 **Node `24.18.0`**（见 `.node-version`）。

```bash
git clone https://github.com/Liyuk/domain-config-engine.git
cd domain-config-engine
npm ci

# 类型检查、编译并运行全部 23 项单元/CLI/MCP 测试
npm run typecheck
npm test

# 构建零 CDN 依赖的静态浏览器到 docs/index.html
npm run build:demo
```

### 常用 CLI 命令（`bin/dce.mjs`）

```bash
# 解析英国 Web 端四层配置，并导出剥离内部节点 ID 的交易域消费契约 DTO
node bin/dce.mjs resolve --country UK --channel web --contract commerce

# 查看单个键值的完整继承溯源瀑布流
node bin/dce.mjs resolve --country UK --channel web --key commerce.payment.allowed_methods --explain

# 运行基线校验或“影子交易”故障注入校验
node bin/dce.mjs lint --scenario baseline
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

## 开源协议

MIT © 2026 Liyuk，详见 [LICENSE](LICENSE)。
