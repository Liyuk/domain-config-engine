---
title: "domain-config-engine：四层隔离的多业务域配置引擎与爆炸半径治理"
seoTitle: "domain-config-engine：多业务域配置与爆炸半径引擎"
description: "零运行时依赖的 Node 24 + 严格 TypeScript 配置治理引擎，将能力、业务策略、展示与编排拆入四个隔离层，用单遍市场继承溯源、解释成本静态门禁与无付费墙 10 状态发布流拦截 200 OK 静默故障。"
primaryQuery: "多业务域配置引擎 市场继承与边界治理"
searchIntent: project
relatedQueries:
  - "多国家配置继承与字段级溯源"
  - "配置变更爆炸半径与 200 OK 静默故障"
  - "防止配置系统变成影子交易引擎"
  - "开源配置治理与 LaunchDarkly 对比"
createdAt: 2026-12-14
updatedAt: 2026-12-17
locale: zh-CN
translationStatus: original
status: active
repositoryUrl: https://github.com/Liyuk/domain-config-engine
draft: true
tags: [open-source, typescript, architecture, systems-design, governance, provenance, risk-management]
translationKey: 2026/12/domain-config-engine
---

做跨国家、多业务域系统时，最初几乎没有团队会立项做一个“配置引擎”。问题往往是从某个页面多了一个 `if country == UK and channel == web` 开始的：页面写一遍，搜索排序写一遍，交易算价和风控再写一遍，增长活动又叠一层临时例外。改一个字段时服务监控全绿、HTTP 响应 200 OK，第二天却发现某一端商品卡片把价格字段抹掉了，或者增长实验把高风险地区的 3DS 校验底线悄悄拉低了。

把之前两篇设计笔记（[《让差异停留在配置层：多业务域平台的架构设计》](/writing/2026/08/configuration-driven-multi-domain-platform/) 与 [《共享核心与本地变化：多地区系统怎样演进》](/writing/2023/03/shared-core-and-local-variation/)）里的边界判断收拢下来后，我写了一套可本地运行的配置引擎与中英双语沙盒浏览器：[domain-config-engine](https://github.com/Liyuk/domain-config-engine)。仓库采用 Node 24 原生工具链和严格 TypeScript 编写，保持零第三方运行时依赖，把四段式数据模型、真实行业案例基准、继承溯源、静态边界检查和 10 状态发布流放进同一个可验证内核里。

## 四段式数据模型与一次解析的架构取舍

如果只看“把不同地区的规则存下来”，一张扁平 KV 表或 JSON 配置库也能跑通。真正把多域系统拖垮的，是同一个键空间里同时混进了“功能开没开”“交易怎么算”“前端放哪几个字段”和“跨系统按什么顺序调”。因此我把内核拆成了四段式求值模型：

`作用域层级 (global → region → country → channel)` × `四层语义隔离 (Capability / BusinessPolicy / Presentation / Orchestration)` × `四种合并策略 (override / additive_union / restricted_intersect / locked_floor)` → `解析结果 + 逐层溯源瀑布 + 无节点 ID 消费契约 DTO`

```mermaid
flowchart TB
    Goal["Design Goal: Reuse stable domain capabilities while keeping market differences governable"]

    subgraph Engine["4-Layer Isolated Configuration & Governance Engine"]
        direction TB
        subgraph L1["1. Typed 4-Layer Registry & Domain ACLs"]
            direction LR
            Cap["Capability<br/>boolean enablement"]
            Pol["Business Policy<br/>merge + locked floors"]
            Pres["Presentation<br/>protocol fields only"]
            Orch["Orchestration<br/>bounded stage DAG"]
        end
        subgraph L2["2. Single-Pass Inheritance & Provenance"]
            direction LR
            Ctx["SHA-256 RuntimeContext<br/>market · industry · surface"]
            Merge["Merge Strategies<br/>override · union · intersect · floor"]
            DTO["Domain Consumer DTO / OFREP<br/>no raw node IDs exposed"]
        end
        subgraph L3["3. Static Boundary Linter & 10-State Release"]
            direction LR
            Cost["Explanation Cost Gate<br/>reject shadow-tx > 20"]
            Silent["Silent 200-OK Guard<br/>contract & supply checks"]
            Gov["10-State Machine<br/>2-person sign-off · O(1) rollback"]
        end
    end

    Outcome["Invariant: Config never mutates domain facts or leaks shadow transaction code"]

    Goal --> Engine
    Engine --> Outcome
```

围绕这张结构，有几个工程决定和常见特性开关或配置中心刻意反着走：

**用四层强类型注册表替代扁平 JSON 开关，用 `restricted_intersect` 与 `locked_floor` 替代单一覆盖。** 在 `src/layers/registry.ts` 里，每个键在注册时就必须声明归属域（`commerce | search | growth | operations | content`）、所属层级、合并策略、复核 TTL 与爆炸半径类别（`money | entitlement | safety | privacy | high_traffic | cosmetic`）。`capability` 层只接受布尔开关，`orchestration` 层只接受有序阶段列表，`presentation` 层在注册期就拒绝定价或结算公式键。更关键的是合并语义：`restricted_intersect` 允许子市场合法收窄父级白名单（例如英国从欧盟允许列表里减去 `sepa`），同时把未经授权的扩权项（例如试图塞入 `crypto_voucher`）拦截并记入 `blocked_additions`。对应的，`locked_floor` 确保全局或区域安全底线只能加强（例如日本将 3DS 验证底线提高到 3），不能被促销实验压低到 2 以下。

**下游业务代码只拿 `RuntimeContext` 哈希与消费契约，看不到内部节点 ID。** `src/resolver/` 在入口处把 `(country, industry, channel, user_state, campaign_stage)` 一次性归一化并计算 SHA-256 `context_hash`。治理面板与 `dce resolve --explain` 可以逐层查看 `schema:default -> global -> region -> country -> channel` 的溯源瀑布流；但向领域服务输出的 `projectToDomainConsumer()` 与 `evaluateOfrepBulk()` 会把所有规则 ID 与节点层级完全剥离——产品代码绝不绑定配置树的内部节点编号。

**用“解释成本门禁”和“200 OK 静默故障检查”提前挡住伪装成配置的业务代码。** `src/guardrails/linter.ts` 不追求图灵完备的规则脚本，反而反过来对每条规则计算“解释成本”（条件深度、跨域引用、耦合字段、表达式运算与外部状态依赖），超过阈值 20 直接拒绝并按差异分流原则建议下沉为插件或领域模型。同时检查器会在 `(市场 × 行业 × 端)` 全矩阵上回放组合结果：一旦出现 `commerce.checkout.enabled = true` 但展示配置把 `price` 或 `currency` 删掉且无回退字段的情况，立刻报出 `DCE_SILENT_200_CONTRACT_DROP`，不等上线变成“服务健康但用户看不见价格”的线上事故。对于在 `>= 3` 个市场稳定出现相同取值的区域例外，引擎会自动标出晋升候选，执行 `dce promote` 收拢进全局核心。

## 三个真实行业案例如何落进这套模型

在 `v1.1.0` 中，我把三类公开可核验的真实行业案例直接编进了 [`src/demo/cases.ts`](https://github.com/Liyuk/domain-config-engine/blob/main/src/demo/cases.ts) 与浏览器首页 Tab 1（`?tab=overview`）：

1. **Shopify Markets & Hydrogen 市场继承（`shopify_markets`）：** Shopify 将共享交易核心与请求边界的 `@inContext` 分离，并将币种拆为展示（Presentment）、店铺本位币（Shop）与结算（Settlement）三条账本。然而其官方[市场继承文档](https://shopify.dev/docs/apps/build/markets/market-inheritance)明确记录了“子市场无法从父级加法目录中反向扣减条目”的限制；同时官方也在 API `2025-04` 起弃用单一 `market.id` / `market.handle`（计划 `2027-01` 移除），引导开发者[迁移至 Market Metafields](https://shopify.dev/docs/apps/build/markets/migrate-to-market-metafields)。本引擎直接用 `restricted_intersect` 填补“子市场依法扣减”的缺口，并用剥离规则 ID 的 `DomainConsumerContract` 避免产品代码耦合节点 ID。
2. **Knight Capital / Slack / LaunchDarkly / Flagsmith 开关失控治理（`flag_sprawl_200`）：** 根据 [SEC Release No. 34-70694](https://www.sec.gov/files/litigation/admin/2013/34-70694.pdf)，2012 年 Knight Capital 因部分服务器部署复用 2003 年遗留开关位，在 45 分钟内发出约 400 万笔错误订单并亏损 4.4–4.6 亿美元；2020 年 Slack 也因回滚开关后残留 HAProxy 状态造成 6 小时中断。现代治理工具（[LaunchDarkly 生命周期与审批](https://launchdarkly.com/docs/home/flags/flag-status)、[Flagsmith 30 天过期检测](https://docs.flagsmith.com/managing-flags/stale-flags)、[OpenFeature / OFREP](https://openfeature.dev/docs/reference/other-technologies/ofrep/)）都在通过“永久 vs 临时分类 + TTL + 审批门控 + 契约化求值”堵住这个洞。本引擎进一步在提交前就通过 `owning_domain`、`ttl_or_review_date` 与 `Explanation Cost <= 20` 阻断“假配置真算价”。
3. **跨国支付、币种精度、税费与法规底线（`US / UK / JP / ID / DE / SG`）：** 真实出海结算绝非字符串翻译——`JPY` 是 0 位小数币种，而 `IDR` 在 [Adyen](https://docs.adyen.com/development-resources/currency-codes) 按 0 位小数处理、在 [Stripe](https://docs.stripe.com/currencies) 却要求 2 位小数且末两位必须为 `00`；`ACH`（最长 4 个工作日）、`Konbini`（3 天有效期，必须等 `payment_intent.succeeded` 而非 `checkout.session.completed`）与 `SEPA`（T+6 与 8 周无条件拒付窗）均为异步履约状态机；税费上美国遵循 *Wayfair* 经济关联展示税前价，而英国（20% VAT）、日本（10% 含税总额）、新加坡（9% GST）、印尼（11% PPN）与德国（含税 + 30 天前最低价）必须依法展示含税价，并叠加上日本[特定商业交易法](https://cloudnine.llc/blog/tokushoho-disclosure-foreign-sellers)、[欧盟 14 天撤回权及 2026 数字撤回按钮](https://commercraft.com/en/returns-in-e-commerce/)与印尼 `PP 80/2019 / UU PDP` 等不可削弱的 `locked_floor` 与 `additive_union` 披露条款。

**为什么不直接基于现有特性开关 SaaS 或策略语言拼装？** 按 2026 年 12 月可核验的公开资料逐一对照过几条路线：

| 方案 | 协议 / 定价（2026-12） | 真实长处 | 具体落空点 |
|---|---|---|---|
| **LaunchDarkly** | 闭源 SaaS（基础版按连接数与 MAU 计费；审批流归入 Enterprise） | 成熟的审批流、Relay Proxy、Release Autopilot 与 OpenFeature 接入 | 开关与 JSON 负载是扁平的，缺少四层隔离、市场继承语义与静态影子代码检查；核心审批受限于企业版 |
| **Statsig** | 闭源 SaaS（Pro \$150/项目/月，SSO/RBAC 归入 Enterprise） | 极佳的 CUPED 实验统计与 Feature Gate / Dynamic Config / Layer 划分 | 面向产品实验而非跨市场多域治理，没有市场继承树、字段级合并策略和边界门禁 |
| **Shopify Markets & Hydrogen** | 商业 SaaS（Basic \$29/月起至 Plus \$2,300/月起） | 最成熟的市场上下文与商品事实分离参照，Hydrogen 2026-10 已 GA | 强绑定 Shopify 自家电商域，无法治理外部自研的搜索、内容和增长服务，且子市场不能反向扣减父级加法目录 |
| **Unleash / Flagsmith / Flipt** | AGPL-3.0 / BSD-3-Clause / FCL-1.0-MIT | 交付成熟、支持本地求值与 Git 原生审计或 OFREP | 开源核心均不同程度移除或付费墙限制多人审批/RBAC/合并提案（\$75/席位/月、\$250/月或 \$2,000/年）；缺少四层结构约束 |
| **OPA / CUE** | Apache-2.0（Go） | 声明式 Rego 鉴权与非图灵完备格统一校验（CUE）极严谨 | 属于无状态求值器或编译期静态校验器，不负责运行期多市场上下文解析、灰度状态机与瞬时回滚 |
| **`domain-config-engine`** | **MIT（Node 24 + 严格 TS）** | **四层隔离、交集扣减与底线锁、解释成本门禁、无付费墙 10 状态治理与 OFREP 导出** | 定位本地优先引擎与验证沙盒，不承担全网高可用 Relay 分发或因果实验数仓 |

## 多国结账演练台、MECE 四页签双语沙盒与 GitOps PR 门禁

在 [`src/demo/dataset.ts`](https://github.com/Liyuk/domain-config-engine/blob/main/src/demo/dataset.ts) 里，我构造了一个覆盖 **5 个市场（`US / UK / JP / ID / SG`）× 3 类商品类型（`retail / digital_goods / b2b`）× 2 个端（`app / web`）× 5 个业务团队** 的 17 键四层配置集，并在 `v1.3.0` 将浏览器首页 Tab 1（`?tab=overview`）重构为 **5 秒看懂的多国结账演练台（Live Checkout Sandbox）**（`#F6F8FA` 差异对比画布、`#312E81` 深靛蓝顶栏、`#4F46E5` 策略差异高亮，支持 `?lang=zh|en` 与右上角 `中文 / EN` 一键切换）：

- **一句话切中真实痛点：** 顶栏直接给出 *“别再在业务代码里到处写 `if (country === 'JP' && app === 'ios')` — 按国家实时预览结账规则，并在上线前自动拦截错误配置 PR。”*
- **左侧交互控制与 3 个“故意改坏试一试”按钮：** 随时切换 `US / UK / JP / SG / ID`、`Web / iOS App`、`普通 / VIP` 与 `黑五大促`；点击“强行关闭英国 3DS 验证”“日本站关闭含税展示”或“印尼免实名拉高货到付款上限”，立即在左侧触发内联 **CI PR 门禁拦截框**（展示违反的不变量、波及矩阵流量百分比与“一键恢复安全配置”）。
- **右侧实时渲染“用户实际看到的结账页面长这样”：** 由引擎实时求值出币种（`USD / GBP / JPY / SGD / IDR`）、含税/税前小计（如日本零小数 `税込`）、可点击支付方式（`Card / Apple Pay / Konbini / PayNow / COD`）、3DS 与 iOS 面容安全徽章以及本地化法定收据脚注，并在底部展示四层**条规覆盖链路**和 1 行 `resolveConfig(...)` 调用。

![Tab 1 英文首页：5 秒多国结账演练台、实时结账卡片预览与 4 层条规覆盖链路](./screenshots/hero.png)

![Tab 1 中文首页：点击“强行关闭英国 3DS 验证”即时触发 CI PR 门禁拦截框与安全保护态结账卡片](./screenshots/hero-zh.png)
*Tab 1（`?tab=overview`）把抽象配置理论收敛成直观的多国结账演练台与“故意改坏试一试”故障注入，5 秒内即可看懂规则如何按市场生效以及 CI 门禁如何在上线前拦住危险改动。*

![Tab 2 配置矩阵与覆盖明细：展示英国 Web 端通过 restricted_intersect 从欧盟父级白名单中扣减 SEPA](./screenshots/explorer.png)
*Tab 2（`?tab=explorer`）聚焦单个运行时上下文的 17 键四层快照。选中 `commerce.payment.allowed_methods` 时，右侧覆盖明细清晰记录了从 `schema:default` 经 `region:eu` 收窄、再到 `country:UK` 用 `restricted_intersect` 合法减去 `sepa` 得到 `["card", "apple_pay", "paypal"]` 的全过程，并可切换查看 `Checkout App DTO` 与 `OFREP v1 Flag`。*

![Tab 3 CI 护栏与爆炸半径矩阵：一条缺少 price 与 currency 的 Web 卡片配置直接命中全 5 个市场共 15 个 Web 单元的静默故障红线，并联动展示静态边界诊断](./screenshots/guardrails.png)
*Tab 3（`?tab=guardrails`）把“爆炸半径矩阵 Diff”和“CI 护栏诊断（`dce lint`）”合并到同一护栏工作台：在上方注入故障或实时编辑规则后，既能看到全 30 个 `(国家 × 商品类型 × 端)` 单元的红绿对比与 `-` / `+` 结构化差异明细，也能在同一页查看复杂度评分表、跨团队 ACL 报错与 `>= 3` 市场共享核心晋升队列，并可通过顶栏或校验器右上角的“复制 PR 门禁配置（CI PR Gate Snippet）”按钮一键复制 [`examples/github-action/dce-lint.yml`](https://github.com/Liyuk/domain-config-engine/blob/main/examples/github-action/dce-lint.yml) 与 `npx dce lint` 门禁命令，直接把同一套检查接入任意仓库的 Pull Request 门禁。*

在 Tab 4（`?tab=release`）与 `dce release` 命令中，高风险变更必须完整走过 `Draft -> Validating -> PendingReview -> Scheduled -> Canary -> Active`（加上 `Deprecated / Archived / Rejected / RolledBack` 共 10 个状态）。AI Agent 通过 `--mcp` 或 `actor.type === 'agent'` 只能提交停留在 `Draft` 状态的提案，试图直接批复会立刻抛出 `AGENT_APPROVAL_FORBIDDEN`；`money / safety / privacy` 级变更必须由 `domain_owner` 与另一位不同身分的 `regional_lead` 双人签字才能排期，并在 Canary 期监控 `silent_200_price_drops` 实现毫秒级快照回滚。

## 当前状态与实际限制

项目目前为 `v1.3.0`（`active` 状态），已补齐开源治理规范（`CONTRIBUTING.md`、`SECURITY.md`、结构化 Issue 模板与只含生产代码的干净 `dist/` 打包），并通过全部严格 `tsc --noEmit` 检查、28 项 `node --test` 单元测试与 CLI/MCP/GitOps 集成测试，以及 headless Chromium 在 1440×900 视口下覆盖 5 国切换、Web/iOS、VIP/大促、3 项危险故障注入与一键恢复、四页签与单行顶栏零报错、零横向溢出的交互回归验证。

不过从真实生产落地来看，这个版本有几处刻意保留的工程限制，使用前需要看清：

1. **内存快照模型，未内置分布式持久化后端：** 当前发布历史与快照存放在进程内内存与本地 JSON 导出中，尚未提供 PostgreSQL 乐观锁表结构或 etcd/Redis 分布监听适配器；接入真实控制面时需要把 `ReleaseGovernanceEngine` 的快照存储替换成持久化事务表。
2. **静态 TypeScript Schema 注册，暂不支持热加载外部 DSL：** 四个隔离层的 Schema 契约当前在代码构建期通过 `LayerRegistry` 注册校验，还没有提供跨进程的远端 Schema 热加载中心或 Wasm 插件沙盒。
3. **Canary 指标与 MCP 工具面保持克制：** 灰度和静默 200 故障回滚接口接受结构化的指标快照参数（`CanaryMetrics`），未内置 Prometheus 或 OpenTelemetry 拉取守护进程；内置 MCP 服务器也故意保持在只读诊断与 `Draft` 提案提交范围内。

以下几类工作，`domain-config-engine` 刻意不做：

- 它不是通用的二进制特性开关控制台或主干 Kill Switch 工具，单国家、单端的小团队直接用轻量开关或本地强类型配置文件会更顺手。
- 它不是全链路实验统计平台，不负责贝叶斯/CUPED 显著性检验、用户分层归因或会话回放。
- 它不是微服务配置热推送总线或机密凭据库，不取代 Nacos、Apollo 或 Vault 来做几千个 JVM 实例的连接保活与密钥托管。
- 它也不是完整的电商主数据中心，自身不拥有商品、订单、库存或用户画像表，只控制各业务域围绕上下文做变化时的边界。
