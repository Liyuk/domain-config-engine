# Competitive Landscape & Architectural Thesis (`domain-config-engine`)

> **Verification Date:** 2026-12-14  
> **Primary Source Essays:**  
> - [*让差异停留在配置层：多业务域平台的架构设计*](https://liyuk.com/writing/2026/08/configuration-driven-multi-domain-platform/)  
> - [*共享核心与本地变化：多地区系统怎样演进*](https://liyuk.com/writing/2023/03/shared-core-and-local-variation/)

---

## 1. Source Thesis & Explicit Non-Goals

### 1.1 Core Engineering Thesis

Multi-country, multi-industry, multi-surface systems rarely fail because they lack a configuration database. They fail because **a single business condition (`country`, `channel`, `industry`, `user_state`) gets reinterpreted independently across pages, search, commerce, and growth** until rules silently fork and change blast radius becomes unknowable.

1. **Four Isolated Configuration Layers (Never One Flat JSON Bucket)**
   - Splitting configuration into four isolated layers keeps responsibilities, owners, and lifecycles distinct:
     1. **Capability:** Answers *"does this market, industry, or surface enable capability X?"*
     2. **Business Policy:** Answers *"once enabled, how do domain rules, supply restrictions, eligibility, and thresholds operate?"*
     3. **Presentation:** Answers *"which fields, components, and ordering appear in a given surface via scenario-scoped protocols?"* (Strictly prohibited from recomputing prices, inventory, or eligibility.)
     4. **Orchestration:** Answers *"in what stage and sequence do independent domain capabilities compose?"*

2. **Market Inheritance & Context Resolution with Strict Domain Ownership**
   - Inbound requests resolve **once** at the edge into an immutable, versioned `RuntimeContext` (`region`, `country`, `industry`, `channel`, `user_state`, `campaign_stage`). Domain services consume their own scoped config snapshots and read-only contracts; pages never re-parse raw country/channel conditionals.
   - **Ownership beats directory structure:** Each domain (`Commerce`, `Search`, `Growth`, `Operations`, `Content`) owns its facts and rule slices, collaborates via read-only contracts, explicit commands, or domain events, and never lets a central configuration platform absorb transactional state.

3. **Sliding-Scale Abstraction & Preventing Shadow Transaction Engines**
   - Unification vs. local customization is a **sliding scale**: abstract only after a rule recurs stably across **≥ 3 markets/scenarios**.
   - **Difference Triage Decision Tree:**
     - Parameter variance → **Configuration**
     - Structural / payload shape variance → **Protocol or Component**
     - Behavioral / state-machine divergence → **Plugin or Independent Module**
     - Fact or access-authority boundary → **Domain-Owned Model**
   - **The Explanation-Cost Boundary:** Configuration must **never** reinvent an unconstrained programming language. Rules encoding execution order, cross-domain state coupling, deep conditional nesting, and inline math formulas are transaction code disguised as configuration and must be rejected.

4. **Blast-Radius Governance, 10-State Release Machine & "200-OK Silent Failure" Controls**
   - Changes affecting **money/pricing, user entitlements, content safety/compliance, privacy, or high traffic** are operationally equivalent to code deployments.
   - **10-State Release State Machine:** `Draft → Validating → PendingReview → Scheduled → Canary → Active → Deprecated → Archived` (with `Rejected` and `RolledBack` transitions), two-person distinct approval, canary guardrails, and instant immutable snapshot rollback — explicitly catching **HTTP 200 OK silent failures** where a service stays healthy while prices drop or entitlements starve.

### 1.2 Explicit Non-Goals

`domain-config-engine` intentionally does **NOT** try to become:
- **A Turing-complete rule/workflow DSL or shadow transaction engine** executing cross-service mutations inside config payloads.
- **A "super domain model" merging Content, Search, Commerce, and Growth** into one shared schema or transactional database.
- **A runtime microservice service-discovery / secret vault** competing with Nacos, Consul, or HashiCorp Vault for JVM config pushing and infrastructure secrets.
- **A hosted SaaS analytics/A/B experimentation warehouse** competing with Statsig or GrowthBook on CUPED/sequential statistics and session replay.
- **A low-code page/CMS layout builder** where frontend page trees dictate backend domain boundaries.
- **A premature "configure everything on day 1" enterprise monolith** before patterns stabilize across `≥ 3` contexts.

---

## 2. Verified Competitor Comparison Matrix (2026-12)

All GitHub metrics, licenses, release tags, and `pushed_at` timestamps were verified live via `gh api` on **2026-12-14**. Commercial pricing, licensing changes, and MCP capabilities were verified directly against vendor documentation pages.

| Name & URL | License / Pricing (2026-12) | Verified 2026-12 Traction | Core Positioning | Architecture & Ops Friction | Privacy / Data Boundary | AI / MCP Integration | Real Strengths | Real Limitations |
|---|---|---|---|---|---|---|---|---|
| **LaunchDarkly**<br>https://launchdarkly.com | Proprietary SaaS;<br>Developer **$0** (`5` conns, `1K` MAU, `5K` AI runs); Foundation **$10/conn/mo + $8.33/1K MAU** yearly; Enterprise custom | Commercial leader; 30+ SDKs; Hulu, Honeycomb, Dior | Enterprise feature-management, AgentControl & Release Autopilot | Zero infra for SaaS; optional self-hosted Relay Proxy; per-connection billing multiplies cost | Multi-tenant US/EU SaaS (SOC 2, ISO 27001); Private Attributes omit PII | Hosted & local MCP servers, AgentControl, Release Autopilot | Mature approvals, release pipelines, guarded rollouts, OpenFeature providers | **Flat flag/JSON model** lacks 4-layer semantic isolation; no hierarchical market inheritance (`override` vs `restricted_intersect`); **approvals gated to Enterprise** |
| **Statsig** *(Amplitude)*<br>https://www.statsig.com | Proprietary SaaS;<br>Developer **$0** (`2M` events/mo); Pro **$150/mo per project** (`5M` events); Enterprise custom | Commercial leader (acquired by OpenAI Sep 2025; Amplitude took over May 2026) | Product experimentation, analytics, feature gates, Dynamic Configs | SaaS cloud with 30+ SDKs; streaming requires self-hosted Forward Proxy; Warehouse Native on Enterprise | Multi-tenant cloud; exposure/event logs stream to cloud unless Warehouse Native | **Statsig MCP V3**, Statbot, AI Configs & evals | Free flag checks at scale; separates Gates, Dynamic Configs, and mutually exclusive Layers; strong CUPED stats | **Pro is single-project**; SSO/RBAC gated to Enterprise; **no presentation/orchestration isolation**, no market inheritance tree, no shadow-logic linter |
| **Shopify Markets & Hydrogen**<br>https://shopify.dev/docs/apps/build/markets | Commercial SaaS;<br>Basic **$29/mo**, Grow **$79/mo**, Advanced **$299/mo**, Plus **from $2,300/mo**; Hydrogen MIT | Powers millions of stores (`$1.1T+` GMV); Hydrogen 2026-10 GA | Multi-market commerce context resolution, pricing, catalogs, domains | Zero infra for Shopify core; Hydrogen runs on Oxygen/Cloudflare/Node; deprecated market IDs forced `market metafields` migration | Multi-tenant Shopify SaaS (PCI Level 1) | Sidekick commerce AI + WebMCP in Hydrogen 2026-10 | Best real-world model for **market context vs. domain capability** and override vs. additive inheritance | **Locked to Shopify's commerce domain** (cannot govern independent Search/Content/Growth services); **child markets cannot subtract parent additive catalogs** |
| **Unleash**<br>https://github.com/Unleash/unleash | **AGPL-3.0** OSS core (`1` project, `2` envs, no SSO/RBAC/approvals); Enterprise **$75/seat/mo** (5-seat min) | **14,378★** (TypeScript, pushed `2026-12-14`, `v8.4.0`) | Enterprise FeatureOps platform with strategies, 4-eyes approvals, Impact Metrics | Self-hostable Node.js/Postgres + optional Enterprise Edge; 25+ local-eval SDKs | Server-side SDKs evaluate locally (no PII leaves network) | Remote MCP server (`Claude Code`, `Cursor`, `Copilot`) + IDE hooks | Predictable per-seat Enterprise pricing; 4-eyes change requests; Prometheus Impact Metrics auto-pause | **AGPL-3.0 OSS omits RBAC, SSO, and 4-eyes approval workflows**; strategies & JSON payloads are flat — no 4-layer isolation or explanation-cost linter |
| **Flagsmith**<br>https://github.com/Flagsmith/flagsmith | **BSD-3-Clause** OSS core; Cloud **$0** / **$40/mo** / **$250/mo** (`5M` req, RBAC/change requests); Enterprise custom | **10,612★** (Python, pushed `2026-12-14`, `v2.299.0`) | Python-built open-source feature flags, remote config, segments | Docker/Helm/OpenShift (Django/Postgres + optional Edge API); Cloud meters reqs | Self-hosted keeps traits/identities on-prem; 8-region Cloud Edge | Official Streamable HTTP + stdio MCP server | Permissive BSD-3-Clause Python stack; v2 feature versioning; clean OpenFeature + OAuth MCP | **RBAC, change requests, audit logs gated to `$250–$300/mo` Scale-Up or Enterprise**; no market inheritance provenance or shadow-logic linter |
| **Flipt**<br>https://github.com/flipt-io/flipt | **FCL-1.0-MIT** v2 server; Free self-host core; **Flipt Pro $200/mo** or **$2,000/yr** (Flipt Cloud shut down Aug 2025) | **4,962★** (Go, pushed `2026-12-12`, `v2.14.2`) | Git-native, zero-DB single-binary feature management + OFREP | Single Go binary storing flags directly in Git; SSE real-time updates free | **100% self-hosted data sovereignty**; air-gapped Pro license | Official MCP server for Git-backed flag read/eval | Git-native auditability, zero-DB runtime, full **OFREP / OpenFeature** compliance | **No SaaS option**; Pro gates SCM merge proposals & GPG signing; scoped purely to flags/segments — no 4-layer split or blast-radius simulation |
| **Open Policy Agent (OPA)**<br>https://github.com/open-policy-agent/opa | **Apache-2.0** OSS (CNCF Graduated); Styra founders acqui-hired Aug 2025, Styra DAS sunsetting | **12,583★** (Go, pushed `2026-12-14`, `v1.23.2`) | General-purpose **Rego** policy-as-code engine (`PDP`) | Embeddable Go lib, REST sidecar, or Wasm; requires DIY bundle control plane | 100% local evaluation; decision logs stay in-house | Ecosystem OPA MCP servers (`@orygn/opa-mcp`) | Declarative Rego evaluation, strong unit testing, Wasm/bundle versioning | **Stateless evaluator only** — no 4-layer config semantics, no inheritance provenance explorer, no built-in 10-state canary/approval lifecycle |
| **CUE (`cue-lang/cue`)**<br>https://github.com/cue-lang/cue | **Apache-2.0** OSS language & CLI; **CUE Central Registry / CUE Hub Gate** commercial | **6,374★** (Go, pushed `2026-12-13`, `v0.18.0`) | Lattice-based, **non-Turing-complete** config validation & unification | CLI (`cue vet`, `cue export`) + Go APIs + OCI module registry | Local CLI/CI keeps configs in-house | Positioned explicitly as **deterministic check for AI-written config** | Order-independent lattice unification guarantees termination; CUE Hub Gate PR impact summaries | **Static compile-time tool, NOT a runtime delivery/release engine** — no runtime user-state eval, canary guardrails, or rollback state machine |
| **`domain-config-engine`** | **MIT** OSS (Node 24 + strict TS, zero runtime deps) | Local-first OSS engine + static Explorer | **4-layer business-domain config, provenance, boundary linter & 10-state governance** | Single CLI/TS engine + zero-CDN static Explorer + OFREP v1 export | 100% local / in-repo; node-ID-free product DTOs | Read + Draft-proposal-only MCP server (human approval mandatory) | Enforces 4-layer isolation, solves Shopify's `restricted_intersect` gap, Explanation Cost linter, unpaywalled 10-state governance & Silent 200-OK simulation | Not a hosted multi-region Relay SaaS or AB-testing warehouse; currently in-memory snapshot model without built-in distributed Postgres/etcd consensus storage |

### 2.1 Additional Ecosystem Notes (Verified 2026-12)
- **GrowthBook (`growthbook/growthbook`, 8,718★, MIT core + Enterprise):** Strongest warehouse-native experimentation platform with `@growthbook/mcp`, but Enterprise gates approvals/ramp schedules and lacks 4-layer architectural boundaries or market inheritance trees.
- **OpenFeature (`open-feature/spec` 1,310★, `flagd` 1,036★, Apache-2.0):** CNCF Incubating vendor-neutral flag API and OFREP spec — serves as an **ideal downstream export target** (`src/adapters/ofrep.ts`) rather than a governance competitor.
- **Apollo (29,820★) & Nacos (33,572★, Apache-2.0):** Dominant JVM microservice KV/YAML centers, but untyped namespaces allow teams to mix cross-domain rules and shadow transaction logic freely.
- **Hypertune (`hypertune.com` / `@flags-sdk/hypertune`):** Discontinued in August 2026 (`@flags-sdk/hypertune` deprecated in Vercel Flags SDK). Not an active benchmark option.

---

## 3. Four Whitespace Gaps & Implemented Differentiators

1. **Typed 4-Layer Registry & Domain ACLs (`src/layers/registry.ts`):** Every key declares `layer`, `owning_domain`, `merge_strategy`, `ttl_or_review_date`, and `blast_radius`, rejecting cross-domain unauthorized writes and isolating `Capability`, `BusinessPolicy`, `Presentation`, and `Orchestration`.
2. **Single-Pass Multi-Dimensional Inheritance Engine + Cell-Level Provenance (`src/resolver/`):** Normalizes `(country, industry, channel, user_state, campaign_stage)` once into a SHA-256 `RuntimeContext`, evaluates `global -> region -> country -> channel` across `override`, `additive_union`, **`restricted_intersect`** (explicitly allowing child markets to subtract parent allowlist items without unauthorized expansion), and **`locked_floor`**, and projects clean DTOs without leaking brittle internal node IDs.
3. **Static "Shadow-Transaction" Boundary Linter (`src/guardrails/linter.ts`):** Computes per-rule **Explanation Cost** (failing above 20), rejects transaction math inside config, catches **HTTP 200-OK Silent Business Failures** (dropping mandatory fields like `price`/`currency` with no fallback), flags raw request attribute re-interpretation, and surfaces `>= 3` market duplicate overrides via **Shared-Core Promotion Detection**.
4. **Unpaywalled 10-State Release Governance & OpenFeature/OFREP Bridge (`src/release/state-machine.ts`, `src/adapters/ofrep.ts`):** Ships the complete 10-state lifecycle, distinct two-person approval (`domain_owner !== regional_lead`), AI agent non-approval enforcement, canary HTTP-200 silent failure guardrails, and O(1) deterministic snapshot rollback without enterprise paywalls.
5. **Interactive Blast-Radius & "Silent 200-OK Failure" Explorer (`docs/index.html`):** Zero-CDN static web explorer (plus CLI + read/proposal-only MCP server) for inspecting provenance waterfalls, running 30-cell Matrix Diffs, injecting boundary faults, and stepping changes through governance.

---

## 4. Who Should NOT Use `domain-config-engine`

1. **Teams wanting simple boolean release toggles or trunk-based kill switches:** Use **Flipt** (`FCL-1.0-MIT`), **Flagsmith** (`BSD-3-Clause`), **GO Feature Flag** (`MIT`), or **ConfigCat**.
2. **Growth teams needing full-stack Bayesian/CUPED A/B statistics and session replay:** Use **GrowthBook** or **Statsig**.
3. **Teams needing pure ABAC/RBAC request authorization or Kubernetes/Terraform manifest unification:** Use **OPA** / **Cedar** for authz or **CUE** (`Apache-2.0`) for IaC schema unification.
4. **Java/Spring microservice fleets seeking service discovery & dynamic JVM property push:** Use **Nacos** or **Apollo**.
5. **Standard Shopify merchants without independent Search, Content, and Growth engines:** Use **Shopify Markets + Hydrogen** natively.
6. **Single-country, single-surface MVPs:** Keep simple typed local config until variations stabilize across `>= 3` contexts.
