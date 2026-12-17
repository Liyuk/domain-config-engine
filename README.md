# domain-config-engine

**Stop scattering `if (country === 'JP' && app === 'ios')` across code — preview exact checkout rules per market and block bad config PRs before deploy.**

A zero-dependency **Node 24 + strict TypeScript** configuration engine and bilingual **ZH/EN Live Checkout Sandbox** (`US / UK / JP / SG / ID` × `Web / iOS App`) with single-pass inheritance traces, CI PR guardrails, 30-cell blast-radius diffs, 10-state canary rollbacks, and OpenFeature/OFREP export.

[![CI](https://github.com/Liyuk/domain-config-engine/actions/workflows/ci.yml/badge.svg)](https://github.com/Liyuk/domain-config-engine/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-0f766e.svg)](LICENSE)
[![Node 24](https://img.shields.io/badge/Node-24.18.0-339933.svg)](.node-version)

[Live Checkout Sandbox (EN)](https://liyuk.github.io/domain-config-engine/?tab=overview&lang=en) · [在线多国结账演练台 (中文)](https://liyuk.github.io/domain-config-engine/?tab=overview&lang=zh) · [中文文档 (README.zh-CN.md)](README.zh-CN.md) · [Competitive Landscape](docs/COMPETITIVE_LANDSCAPE.md) · [Project Story (ZH)](docs/PROJECT_STORY.md)

---

## Why This Exists

Multi-country checkout systems rarely fail because they lack a key-value store. They fail because the same `country`, `channel`, `tier`, and `promo` conditions get reinterpreted independently across storefront UI, payments, tax, fraud, and promos until rules silently fork and nobody knows what a JSON edit will break.

`domain-config-engine` (`v1.3.0`) solves this with **zero runtime dependencies**:

1. **5-Second Market & Checkout Preview:** Switch between `US / UK / JP / SG / ID`, `Web / iOS App`, `Standard / VIP`, and `Black Friday / Promo Override` to see the exact customer-facing checkout card (currency, tax-inclusive vs. tax-exclusive totals, payment rails like `Konbini` / `PayNow` / `COD`, 3DS floor, and legal receipt footer) plus the 1-line `resolveConfig(...)` call.
2. **Block Bad Config PRs Before Deploy:** Built-in CI guardrails catch 3DS/PSD2 bypasses (`DCE_LOCKED_FLOOR_VIOLATION`), Japanese tax-inclusive display violations (`DCE_STATUTORY_TAX_DISPLAY`), KYC-free COD ceiling spikes (`DCE_RISK_CEILING_EXCEEDED`), inline pricing formulas (`DCE_SHADOW_TRANSACTION`), and missing product-card prices (`DCE_SILENT_200_CONTRACT_DROP`).
3. **Child Markets Can Subtract Rails Without Breaking Floors:** `restricted_intersect` lets `UK` drop `SEPA` from EU rails while blocking rogue additions (`crypto_voucher`), and `locked_floor` guarantees promo flags never weaken 3DS/KYC minimums.

![domain-config-engine v1.3.0 Live Checkout Sandbox (EN)](docs/screenshots/hero.webp)

![domain-config-engine v1.3.0 Live Checkout Sandbox with inline CI PR Gate Alert (ZH)](docs/screenshots/hero-zh.webp)

---

## The 4-Part Data Model & 3 Real Industry Cases

Every configuration lookup evaluates a deterministic 3-axis contract:

`Scope Hierarchy (global → region → country → channel)` × `4 Isolated Layers (Capability / BusinessPolicy / Presentation / Orchestration)` × `4 Merge Strategies (override / additive_union / restricted_intersect / locked_floor)` → `Resolved Cell + Provenance + Product Contract DTO`

| Real Industry Case | Documented Failure / Constraint | How `domain-config-engine` Models & Fixes It |
|---|---|---|
| **1. Shopify Markets & Hydrogen** | Child markets cannot subtract inherited additive catalogs; raw `market.id`/`handle` broke nested sub-markets (deprecated API `2025-04`, removal `2027-01`). | `restricted_intersect` lets `country:UK` subtract `sepa` from EU rails while blocking rogue additions (`crypto_voucher`); `projectToDomainConsumer()` strips all internal rule/node IDs. |
| **2. Knight Capital / Slack / LaunchDarkly / Flagsmith** | Reused 2003 flag bit lost `$440M–$460M` in 45 min (Knight Capital); rollback left stale HAProxy state for 6h (Slack); unowned flags cause HTTP 200-OK silent failures. | Requires `owning_domain` ACLs + `ttl_or_review_date`, enforces `Explanation Cost <= 20`, and blocks missing `price`/`currency` fields before Canary (`DCE_SILENT_200_CONTRACT_DROP`). |
| **3. Multi-Market Payments, Tax & Compliance (`US / UK / JP / ID / DE / SG`)** | `JPY` 0-decimal vs `IDR` cross-PSP minor-unit traps (Adyen 0-dec vs Stripe 2-dec); async settlement (`ACH` 4d, `Konbini` 3d, `SEPA` T+6); tax-exclusive vs VAT/GST-inclusive; `Tokushoho` & `GDPR`. | Separates gateway rails (`Capability`/`Policy`), non-waivable statutory `locked_floor`s (`JP 3DS >= 3`), statutory tax/COD ceiling checks, `additive_union` legal disclosures, and async orchestration gates. |

---

## Core Architecture & 4-Tab Workbench

### 1. Typed 4-Layer Isolated Registry & Domain ACLs (`src/layers/registry.ts`)
Every schema key declares `owning_domain` (`commerce | search | growth | operations | content`), `layer` (`capability | business_policy | presentation | orchestration`), `merge_strategy`, `ttl_or_review_date`, `owner`, and `blast_radius` (`money | entitlement | safety | privacy | high_traffic | cosmetic`).
- `capability` keys are restricted to `boolean` enablement switches.
- `orchestration` keys are restricted to bounded `stage_list` pipelines.
- `presentation` keys are structurally blocked from pricing/settlement math keys.
- Domain ACLs (`assertDomainWriteAccess`) prevent `growth` from writing `commerce.*` keys.

### 2. Single-Pass Multi-Dimensional Inheritance + Cell-Level Provenance (`src/resolver/`)
Normalizes `(country, industry, channel, user_state, campaign_stage)` **once** into an immutable SHA-256 `RuntimeContext` and evaluates `default -> global -> region (na/apac/eu) -> country (US/UK/JP/ID/SG) -> channel (app/web)` in a single deterministic pass across `override`, `additive_union`, `restricted_intersect`, and `locked_floor`.

![Tab 2 Config Matrix & PR Diff showing UK restricted_intersect payment narrowing](docs/screenshots/explorer.webp)

### 3. Static Boundary Linter & Blast-Radius Matrix Diff (`src/guardrails/`, `src/diff/`)
- **Statutory & Risk Guardrails:** Catches `DCE_LOCKED_FLOOR_VIOLATION` (skipping 3DS in UK/EU), `DCE_STATUTORY_TAX_DISPLAY` (hiding tax-inclusive pricing in Japan), and `DCE_RISK_CEILING_EXCEEDED` (raising Indonesia COD ceiling without KYC).
- **Rule Complexity Budget (Threshold = 20):** Flags rules disguising transaction code inside config and routes them via the Difference Triage matrix (`Plugin` vs `Domain Model` vs `Protocol`).
- **HTTP 200-OK Silent Failure Guard & 30-Cell Matrix Diff:** Simulates `(Market × Product Type × Channel)` and rejects presentation overrides that drop mandatory contract fields (`price`, `currency`) without a protocol fallback.
- **Shared-Core Promotion Detector (`dce promote`):** Flags identical regional overrides duplicated across `>= 3` markets (`US`, `UK`, `SG` 24h refund window) and consolidates them into `global` core.

![Tab 3 CI Guardrails & Schema Rules catching a Silent 200-OK price field drop across all 15 web cells](docs/screenshots/guardrails.webp)

### 4. Unpaywalled 10-State Release Governance & OpenFeature/OFREP Bridge (`src/release/`, `src/adapters/ofrep.ts`)
- Full 10-state machine included natively without enterprise paywalls:
  `Draft → Validating → PendingReview → Scheduled → Canary → Active → Deprecated → Archived` (+ `Rejected` / `RolledBack`).
- **Two-Person Distinct Approval:** High/critical changes require distinct `domain_owner` and `regional_lead` approvals (`domain_owner !== regional_lead`).
- **AI Agent Safety Boundary:** `--mcp` / `agent` actors can inspect provenance, compute diffs, and submit `Draft` proposals, but are physically blocked (`AGENT_APPROVAL_FORBIDDEN`) from approving or activating releases.
- **Canary Silent-200 Guardrails & Instant Rollback:** Restores the previous immutable `snapshot_hash` in O(1) on breach.
- **OpenFeature / OFREP v1 Export:** Emits standard OFREP single and bulk evaluation bundles without brittle node IDs.

### 5. Bilingual 4-Tab Workbench (`docs/index.html`)
Served directly from `/docs` via GitHub Pages (with `.nojekyll`), toggleable between **EN** and **中文** (`?lang=en|zh`), with a 1-click **CI PR Gate Snippet** modal:
1. **`?tab=overview`** — **Live Checkout Sandbox**: Pick `US / UK / JP / SG / ID`, `Web / iOS App`, `Standard / VIP`, and `Black Friday / Promo Override`; watch the **Live Mini Checkout Card** update in real time; click 3 **"Try Breaking Production"** buttons to trigger live inline CI PR Gate alerts and revert with 1 click; inspect the 4-layer **"Why did this win?"** waterfall + 1-line `resolveConfig(...)` call.
2. **`?tab=explorer`** — **Config Matrix & PR Diff**: All 17 typed keys resolved across the 4 layers with step-by-step **Override Trace**, **Checkout App DTO**, and **OFREP v1** JSON inspector.
3. **`?tab=guardrails`** — **CI Guardrails & Schema Rules**: Live JSON rule editor + fault presets driving both the **30-Cell Blast-Radius Diff** and **CI Guardrail Diagnostics (`dce lint`)**.
4. **`?tab=release`** — **Canary & Rollback Audit**: Interactive **10-State Governance** pipeline, two-person sign-offs, Canary silent-failure rollback, audit trail, and live **OFREP** export.

---

## GitOps PR Gate (`examples/github-action/dce-lint.yml`)

Drop [`examples/github-action/dce-lint.yml`](examples/github-action/dce-lint.yml) into your repository at `.github/workflows/dce-lint.yml` (or copy it in 1 click via **CI PR Gate Snippet** in the Explorer) to enforce 4-layer isolation, Domain ACLs, `Explanation Cost <= 20`, and Silent 200-OK contract checks on every pull request:

```bash
# Run strict schema, ACL, and Silent 200-OK verification against your config spec
npx dce lint --file examples/github-action/sample-rules.json --strict

# Simulate 30-cell Blast-Radius Matrix Diff before merging
npx dce diff --patch examples/github-action/sample-rules.json --json

# Zero-install CI invocation
npx --yes --package=domain-config-engine@^1.3.0 dce lint --file config/domain-rules.json --strict
```

---

## Quick Start

Requires **Node `24.18.0`** (`.node-version`).

```bash
git clone https://github.com/Liyuk/domain-config-engine.git
cd domain-config-engine
npm ci

# Typecheck, compile TypeScript, and run all 28 unit/CLI/MCP tests
npm run typecheck
npm test

# Build standalone bilingual Explorer into docs/index.html
npm run build:demo
```

### CLI Commands (`bin/dce.mjs`)

```bash
# Resolve UK Web configuration and export clean Commerce domain contract DTO
node bin/dce.mjs resolve --country UK --channel web --contract commerce

# Inspect cell-level provenance waterfall in JSON
node bin/dce.mjs resolve --country UK --channel web --key commerce.payment.allowed_methods --explain

# Lint baseline, a rules file, or shadow-transaction fault injection
node bin/dce.mjs lint --scenario baseline
node bin/dce.mjs lint --file examples/github-action/sample-rules.json --strict
node bin/dce.mjs lint --scenario shadow_tx

# Simulate 30-cell Blast-Radius Matrix Diff for a Silent 200-OK failure
node bin/dce.mjs diff --scenario silent_200

# Detect and promote >=3 market identical regional overrides
node bin/dce.mjs promote
node bin/dce.mjs promote --key commerce.refund.auto_approve_window_hours

# Step through 10-state governance lifecycle (or simulate canary silent-200 rollback)
node bin/dce.mjs release --scenario uk_bnpl_rollout
node bin/dce.mjs release --scenario uk_bnpl_rollout --canary-fail

# Export OpenFeature / OFREP v1 evaluation JSON
node bin/dce.mjs ofrep-export --country JP --channel app

# Start read + Draft-proposal-only MCP stdio server
node bin/dce.mjs --mcp
```

---

## Competitive Comparison Summary (Verified 2026-12)

Full citations, live metrics, and pricing breakdowns live in [docs/COMPETITIVE_LANDSCAPE.md](docs/COMPETITIVE_LANDSCAPE.md).

| Tool | Model | What It Solves Well | Why It Stops Short Here |
|---|---|---|---|
| **LaunchDarkly** | Commercial SaaS | Enterprise approvals, Relay Proxy, OpenFeature | Flat flags without 4-layer isolation or market inheritance; approvals gated to Enterprise |
| **Statsig** | Commercial SaaS | CUPED experimentation, Gates/Layers/Dynamic Configs | Pro single-project (`$150/mo`), Enterprise-gated RBAC/SSO, no market tree or boundary linter |
| **Shopify Markets** | Commercial Commerce SaaS | Market context vs. domain data; `market metafields` | Locked to Shopify commerce; child markets cannot subtract parent additive catalogs |
| **Unleash / Flagsmith / Flipt** | AGPL / BSD / FCL OSS + Pro | Solid boolean/JSON flag delivery & Git/Postgres ops | Approvals/RBAC paywalled (`$75/seat/mo` or `$250/mo` or `$2k/yr`); flat rules without 4-layer boundaries |
| **OPA / CUE** | Apache-2.0 Policy / Schema | Rego evaluation (`OPA`); non-Turing lattice unification (`CUE`) | Stateless/compile-time validators — no runtime context resolver, 10-state canary machine, or blast-radius matrix |
| **`domain-config-engine`** | **MIT (Node 24 + TS)** | **4-layer isolation, `restricted_intersect` + `locked_floor`, Shadow-Tx linter, unpaywalled 10-state governance & OFREP** | Local-first engine & simulator; does not replace distributed SaaS Relay CDNs or warehouse A/B stats |

---

## Who Should NOT Use This

1. **Simple boolean feature toggles / kill switches:** Use **Flipt**, **Flagsmith**, **GO Feature Flag**, or **ConfigCat**.
2. **Full-stack causal A/B experimentation & session replay:** Use **GrowthBook** or **Statsig**.
3. **Pure RBAC/ABAC authorization or Kubernetes/Terraform validation:** Use **OPA** / **Cedar** or **CUE**.
4. **High-throughput JVM service discovery & hot-reloaded Spring properties:** Use **Nacos** or **Apollo**.
5. **Standard Shopify storefronts without independent Search/Content/Growth services:** Use **Shopify Markets + Hydrogen** directly.
6. **Single-country, single-surface MVPs:** Keep simple typed local config until rules stabilize across `>= 3` contexts.

---

## Contributing, Security & License

- **Contributing:** See [CONTRIBUTING.md](CONTRIBUTING.md) and [`AGENTS.md`](AGENTS.md) for invariants and verification commands.
- **Security:** Report ACL, `locked_floor`, agent-boundary, or XSS issues privately via [SECURITY.md](SECURITY.md).
- **License:** MIT © 2026 Liyuk. See [LICENSE](LICENSE).
