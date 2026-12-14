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
locale: zh-CN
translationStatus: original
status: active
repositoryUrl: https://github.com/Liyuk/domain-config-engine
draft: true
tags: [open-source, typescript, architecture, systems-design, governance, provenance, risk-management]
translationKey: 2026/12/domain-config-engine
---

做跨国家、多业务域系统时，最初几乎没有团队会立项做一个“配置引擎”。问题往往是从某个页面多了一个 `if country == UK and channel == web` 开始的：页面写一遍，搜索排序写一遍，交易算价和风控再写一遍，增长活动又叠一层临时例外。改一个字段时服务监控全绿、HTTP 响应 200 OK，第二天却发现某一端商品卡片把价格字段抹掉了，或者增长实验把高风险地区的 3DS 校验底线悄悄拉低了。

把之前两篇设计笔记（[《让差异停留在配置层：多业务域平台的架构设计》](/writing/2026/08/configuration-driven-multi-domain-platform/) 与 [《共享核心与本地变化：多地区系统怎样演进》](/writing/2023/03/shared-core-and-local-variation/)）里的边界判断收拢下来后，我写了一套可本地运行的配置引擎与静态沙盒浏览器：[domain-config-engine](https://github.com/Liyuk/domain-config-engine)。仓库采用 Node 24 原生工具链和严格 TypeScript 编写，保持零第三方运行时依赖，把四层边界、继承溯源、静态边界检查和 10 状态发布流放进同一个可验证内核里。

## 四层边界与一次解析的架构取舍

如果只看“把不同地区的规则存下来”，一张扁平 KV 表或 JSON 配置库也能跑通。真正把多域系统拖垮的，是同一个键空间里同时混进了“功能开没开”“交易怎么算”“前端放哪几个字段”和“跨系统按什么顺序调”。因此我把内核拆成了四层隔离与一条单向治理链路：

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

**用四层强类型注册表替代扁平 JSON 开关，用 `restricted_intersect` 与 `locked_floor` 替代单一覆盖。** 在 `src/layers/registry.ts` 里，每个键在注册时就必须声明归属域（`commerce | search | growth | operations | content`）、所属层级、合并策略、复核 TTL 与爆炸半径类别（`money | entitlement | safety | privacy | high_traffic | cosmetic`）。`capability` 层只接受布尔开关，`orchestration` 层只接受有序阶段列表，`presentation` 层在注册期就拒绝定价或结算公式键。更关键的是合并语义：Shopify Markets 公开文档曾明确指出子市场无法从父级加法目录中反向删减条目；引擎里的 `restricted_intersect` 允许子市场合法收窄父级白名单（例如英国从欧盟允许列表里减去 `sepa`），同时把未经授权的扩权项（例如试图塞入 `crypto_voucher`）拦截并记入 `blocked_additions`。对应的，`locked_floor` 确保全局或区域安全底线只能加强（例如日本将 3DS 验证底线提高到 3），不能被促销实验压低到 2 以下。

**下游业务代码只拿 `RuntimeContext` 哈希与消费契约，看不到内部节点 ID。** `src/resolver/` 在入口处把 `(country, industry, channel, user_state, campaign_stage)` 一次性归一化并计算 SHA-256 `context_hash`。治理面板与 `dce resolve --explain` 可以逐层查看 `schema:default -> global -> region -> country -> channel` 的溯源瀑布流；但向领域服务输出的 `projectToDomainConsumer()` 与 `evaluateOfrepBulk()` 会把所有规则 ID 与节点层级完全剥离。这也是借鉴 Shopify 从易碎的单市场 ID 迁移到 `market metafields` 背后的教训——产品代码绝不绑定配置树的内部节点编号。

**用“解释成本门禁”和“200 OK 静默故障检查”提前挡住伪装成配置的业务代码。** `src/guardrails/linter.ts` 不追求图灵完备的规则脚本，反而反过来对每条规则计算“解释成本”（条件深度、跨域引用、耦合字段、表达式运算与外部状态依赖），超过阈值 20 直接拒绝并按差异分流原则建议下沉为插件或领域模型。同时检查器会在 `(市场 × 行业 × 端)` 全矩阵上回放组合结果：一旦出现 `commerce.checkout.enabled = true` 但展示配置把 `price` 或 `currency` 删掉且无回退字段的情况，立刻报出 `DCE_SILENT_200_CONTRACT_DROP`，不等上线变成“服务健康但用户看不见价格”的线上事故。对于在 `>= 3` 个市场稳定出现相同取值的区域例外，引擎会自动标出晋升候选，执行 `dce promote` 收拢进全局核心。

**为什么不直接基于现有特性开关 SaaS 或策略语言拼装，也不手写一套通用配置后台？** 开始动手前，我按 2026 年 12 月可核验的公开资料逐一对照过几条路线：

| 方案 | 协议 / 定价（2026-12） | 真实长处 | 具体落空点 |
|---|---|---|---|
| **LaunchDarkly** | 闭源 SaaS（基础版按连接数与 MAU 计费；审批流归入 Enterprise） | 成熟的审批流、Relay Proxy、Release Autopilot 与 OpenFeature 接入 | 开关与 JSON 负载是扁平的，缺少四层隔离、市场继承语义与静态影子代码检查；核心审批受限于企业版 |
| **Statsig** | 闭源 SaaS（Pro \$150/项目/月，SSO/RBAC 归入 Enterprise） | 极佳的 CUPED 实验统计与 Feature Gate / Dynamic Config / Layer 划分 | 面向产品实验而非跨市场多域治理，没有市场继承树、字段级合并策略和边界门禁 |
| **Shopify Markets & Hydrogen** | 商业 SaaS（Basic \$29/月起至 Plus \$2,300/月起） | 最成熟的市场上下文与商品事实分离参照，Hydrogen 2026-10 已 GA | 强绑定 Shopify 自家电商域，无法治理外部自研的搜索、内容和增长服务，且子市场不能反向扣减父级加法目录 |
| **Unleash / Flagsmith / Flipt** | AGPL-3.0 / BSD-3-Clause / FCL-1.0-MIT | 交付成熟、支持本地求值与 Git 原生审计或 OFREP | 开源核心均不同程度移除或付费墙限制多人审批/RBAC/合并提案（\$75/席位/月、\$250/月或 \$2,000/年）；缺少四层结构约束 |
| **OPA / CUE** | Apache-2.0（Go） | 声明式 Rego 鉴权与非图灵完备格统一校验（CUE）极严谨 | 属于无状态求值器或编译期静态校验器，不负责运行期多市场上下文解析、灰度状态机与瞬时回滚 |
| **`domain-config-engine`** | **MIT（Node 24 + 严格 TS）** | **四层隔离、交集扣减与底线锁、解释成本门禁、无付费墙 10 状态治理与 OFREP 导出** | 定位本地优先引擎与验证沙盒，不承担全网高可用 Relay 分发或因果实验数仓 |

如果直接拿 Postgres + 几张 Django/Node 表从零手写一个后台，头一周确实很快，但通常到第三个月就会因为缺少 `restricted_intersect`、`locked_floor` 合并契约和事前矩阵 diff，被“某个国家悄悄改坏另一个国家支付列表”的救火工单拖垮。反过来把规则模型做成零运行时依赖的 TypeScript 核心并内联进零 CDN 的单文件 HTML，既能让前端沙盒与后端校验共享同一份计算语义，也方便接进现有 CI 门禁。

## 用一套五国电商平台数据集走一遍

为了避免空谈概念，我在 [`src/demo/dataset.ts`](https://github.com/Liyuk/domain-config-engine/blob/main/src/demo/dataset.ts) 里用固定种子 `Seed = 20261214` 构造了一个覆盖 **5 个市场（`US / UK / JP / ID / SG`）× 3 类行业（`retail / digital_goods / b2b`）× 2 个端（`app / web`）× 5 个业务域** 的 16 键四层配置集，并用 `esbuild` 打包进零外部依赖的静态浏览器 `docs/index.html`。

![四层配置与继承溯源浏览器：展示英国 Web 端通过 restricted_intersect 从欧盟父级白名单中扣减 SEPA](./screenshots/hero.png)
*Tab 1（`?tab=explorer`）把 16 个配置键按 Capability、Business Policy、Presentation 与 Orchestration 分组。选中 `commerce.payment.allowed_methods` 时，右侧瀑布流清晰记录了从 `schema:default`（7 种支付工具）经 `region:eu` 收窄为 4 种、再到 `country:UK` 用 `restricted_intersect` 合法减去 `sepa` 得到 `["card", "apple_pay", "paypal"]` 的全过程。同一界面里切换到 `Product Contract DTO` 或 `OFREP v1 Flag` 页签，则能确认业务代码拿到的契约里完全不存在内部规则节点 ID。*

改动哪怕只有一条展示规则，影响面往往跨多个市场与行业。在 Tab 2（`?tab=diff`）里可以实时编辑规则或一键注入预设故障，内核会在 30 个矩阵单元上跑出前后的逐键对比。

![爆炸半径矩阵对比视图：一条缺少 price 与 currency 的 Web 卡片配置直接命中全 5 个市场共 15 个 Web 单元的静默故障红线](./screenshots/blast-radius-diff.png)
*Tab 2（`?tab=diff`）触发“Silent 200-OK Price Drop”预设后，15 个 `App` 单元保持无变化，而 `US / UK / JP / ID / SG` 的全部 15 个 `Web` 单元立刻标红并被 Linter 拦截——服务接口并没有报 500，但缺少降级契约的页面已经把关键价格字段丢掉了。*

而在 Tab 3（`?tab=linter`）与 CLI `dce lint` 中，可以看到“配置越界变成代码”是如何被静态量化的。注入一条夹带 `price * (1 - vip_discount) + tax_override` 公式、4 层条件嵌套和原始请求头读取（`req.headers.x_geo_ip`）的规则后，Explanation Cost 直接冲到 **48 / 20**，`DCE_SHADOW_TRANSACTION`、`DCE_RAW_ATTRIBUTE_LEAK` 与 `DCE_EXPLANATION_COST_EXCEEDED` 三条错误同时拦截并建议把行为逻辑迁入插件或领域服务；同时右侧队列会自动标出 `US / UK / SG` 三国同设 24 小时自动退款窗等已跨 3 个市场稳定重复的配置，点一次按钮即可晋升为全局核心，将区域例外数量压下来。

![静态边界检查器：拦截解释成本 48/20 的影子交易公式并列出两个三市场共享核心晋升候选](./screenshots/boundary-linter.png)
*Tab 3（`?tab=linter`）同时呈现解释成本拆解表、差错分流目标（Triage target）以及可交互执行的共享核心晋升队列。*

在 Tab 4（`?tab=release`）与 `dce release` 命令中，高风险变更必须完整走过 `Draft -> Validating -> PendingReview -> Scheduled -> Canary -> Active`（加上 `Deprecated / Archived / Rejected / RolledBack` 共 10 个状态）。这里我专门加了两条硬护栏：第一，AI Agent 通过 `--mcp` 或 `actor.type === 'agent'` 只能提交停留在 `Draft` 状态的提案，试图直接批复会立刻抛出 `AGENT_APPROVAL_FORBIDDEN`；第二，`money / safety / privacy` 级变更新建发布单后必须由 `domain_owner` 与另一位不同身分的 `regional_lead` 双人签字才能排期。如果 Canary 阶段哪怕 HTTP 5xx 只有 `0.03%`，只要 `silent_200_price_drops > 0` 就会立刻触发 `RolledBack`，在毫秒级恢复上一个不可变 `snapshot_hash`。

## 当前状态与实际限制

项目目前为 `v1.0.0`（`active` 状态），已通过全部严格 `tsc --noEmit` 检查、23 项 `node --test` 单元测试与 CLI/MCP 集成测试，以及 headless Chromium 在 1440×900 视口下四页签零报错、零横向溢出的交互回归验证。

不过从真实生产落地来看，这个版本有几处刻意保留的工程限制，使用前需要看清：

1. **内存快照模型，未内置分布式持久化后端：** 当前发布历史与快照存放在进程内内存与本地 JSON 导出中，尚未提供 PostgreSQL 乐观锁表结构或 etcd/Redis 分布监听适配器；接入真实控制面时需要把 `ReleaseGovernanceEngine` 的快照存储替换成持久化事务表。
2. **静态 TypeScript Schema 注册，暂不支持热加载外部 DSL：** 四个隔离层的 Schema 契约当前在代码构建期通过 `LayerRegistry` 注册校验，还没有提供跨进程的远端 Schema 热加载中心或 Wasm 插件沙盒。
3. **Canary 指标与 MCP 工具面保持克制：** 灰度和静默 200 故障回滚接口接受结构化的指标快照参数（`CanaryMetrics`），未内置 Prometheus 或 OpenTelemetry 拉取守护进程；内置 MCP 服务器也故意保持在只读诊断与 `Draft` 提案提交范围内。

以下几类工作，`domain-config-engine` 刻意不做：

- 它不是通用的二进制特性开关控制台或主干 Kill Switch 工具，单国家、单端的小团队直接用轻量开关或本地强类型配置文件会更顺手。
- 它不是全链路实验统计平台，不负责贝叶斯/CUPED 显著性检验、用户分层归因或会话回放。
- 它不是微服务配置热推送总线或机密凭据库，不取代 Nacos、Apollo 或 Vault 来做几千个 JVM 实例的连接保活与密钥托管。
- 它也不是完整的电商主数据中心，自身不拥有商品、订单、库存或用户画像表，只控制各业务域围绕上下文做变化时的边界。
