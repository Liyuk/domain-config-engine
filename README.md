# domain-config-engine

**4-layer business-domain configuration engine with single-pass market inheritance provenance, static shadow-transaction boundary linting, unpaywalled 10-state release governance, OpenFeature/OFREP export, and a bilingual ZH/EN MECE 4-tab Explorer.**

[![CI](https://github.com/Liyuk/domain-config-engine/actions/workflows/ci.yml/badge.svg)](https://github.com/Liyuk/domain-config-engine/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-0f766e.svg)](LICENSE)
[![Node 24](https://img.shields.io/badge/Node-24.18.0-339933.svg)](.node-version)

[Live Interactive 4-Tab Explorer (EN)](https://liyuk.github.io/domain-config-engine/?tab=overview&lang=en) · [在线交互浏览器 (中文)](https://liyuk.github.io/domain-config-engine/?tab=overview&lang=zh) · [中文文档 (README.zh-CN.md)](README.zh-CN.md) · [Competitive Landscape](docs/COMPETITIVE_LANDSCAPE.md) · [Project Story (ZH)](docs/PROJECT_STORY.md)

---

## Why This Exists

Multi-country, multi-domain platforms rarely fail because they lack a key-value store. They fail because the same `country`, `channel`, `industry`, and `user_state` conditions get reinterpreted independently across pages, search, commerce, and growth until rules fork silently and nobody can predict the blast radius of a single JSON edit.

`domain-config-engine` implements an opinionated architecture in **Node 24 + strict TypeScript** with **zero runtime dependencies** and a **bilingual ZH/EN standalone Explorer**:

1. **Flat JSON buckets blur four distinct responsibilities.** Feature-flag tools treat a UI badge toggle, a payment rail restriction, a fraud verification floor, and a checkout orchestration sequence as the same undifferentiated primitive.
2. **Child markets need subtraction and safety floors.** Shopify Markets pioneered market context separation, yet documented that child markets cannot cleanly subtract parent catalog allowlists and deprecated raw `market.id`/`handle` lookups — while flat flag tools offer neither per-field merge semantics nor line-by-line provenance.
3. **Bad config causes "HTTP 200-OK Silent Business Failures."** Dropping a required `price` field from a web product card leaves API responses at HTTP 200 OK while revenue silently vanishes — and enterprise approval/canary guardrails are routinely paywalled behind `$75/seat/mo` or `$250+/mo` tiers.

![domain-config-engine v1.2.0 MECE Tab 1 Data Model & Real Cases Explorer (EN)](docs/screenshots/hero.webp)

![domain-config-engine v1.2.0 MECE Tab 1 Data Model & Real Cases Explorer (ZH)](docs/screenshots/hero-zh.webp)

---

## The 4-Part Data Model & 3 Real Industry Cases

Every configuration lookup evaluates a deterministic 3-axis contract:

`Scope Hierarchy (global → region → country → channel)` × `4 Isolated Layers (Capability / BusinessPolicy / Presentation / Orchestration)` × `4 Merge Strategies (override / additive_union / restricted_intersect / locked_floor)` → `Resolved Cell + Provenance + Product Contract DTO`

| Real Industry Case | Documented Failure / Constraint | How `domain-config-engine` Models & Fixes It |
|---|---|---|
| **1. Shopify Markets & Hydrogen** | Child markets cannot subtract inherited additive catalogs; raw `market.id`/`handle` broke nested sub-markets (deprecated API `2025-04`, removal `2027-01`). | `restricted_intersect` lets `country:UK` subtract `sepa` from EU rails while blocking rogue additions (`crypto_voucher`); `projectToDomainConsumer()` strips all internal rule/node IDs. |
| **2. Knight Capital / Slack / LaunchDarkly / Flagsmith** | Reused 2003 flag bit lost `$440M–$460M` in 45 min (Knight Capital); rollback left stale HAProxy state for 6h (Slack); unowned flags cause HTTP 200-OK silent failures. | Requires `owning_domain` ACLs + `ttl_or_review_date`, enforces `Explanation Cost <= 20`, and blocks missing `price`/`currency` fields before Canary (`DCE_SILENT_200_CONTRACT_DROP`). |
| **3. Multi-Market Payments, Tax & Compliance (`US / UK / JP / ID / DE / SG`)** | `JPY` 0-decimal vs `IDR` cross-PSP minor-unit traps (Adyen 0-dec vs Stripe 2-dec); async settlement (`ACH` 4d, `Konbini` 3d, `SEPA` T+6); tax-exclusive vs VAT/GST-inclusive; `Tokushoho` & `GDPR`. | Separates gateway rails (`Capability`/`Policy`), non-waivable statutory `locked_floor`s (`JP 3DS >= 3`), `additive_union` legal disclosures, localized presentation formats, and async orchestration gates. |

---

## Core Architecture & MECE 4-Tab Explorer

### 1. Typed 4-Layer Isolated Registry & Domain ACLs (`src/layers/registry.ts`)
Every schema key declares `owning_domain` (`commerce | search | growth | operations | content`), `layer` (`capability | business_policy | presentation | orchestration`), `merge_strategy`, `ttl_or_review_date`, `owner`, and `blast_radius` (`money | entitlement | safety | privacy | high_traffic | cosmetic`).
- `capability` keys are restricted to `boolean` enablement switches.
- `orchestration` keys are restricted to bounded `stage_list` pipelines.
- `presentation` keys are structurally blocked from pricing/settlement math keys.
- Domain ACLs (`assertDomainWriteAccess`) prevent `growth` from writing `commerce.*` keys.

### 2. Single-Pass Multi-Dimensional Inheritance + Cell-Level Provenance (`src/resolver/`)
Normalizes `(country, industry, channel, user_state, campaign_stage)` **once** into an immutable SHA-256 `RuntimeContext` and evaluates `default -> global -> region (na/apac/eu) -> country (US/UK/JP/ID/SG) -> channel (app/web)` in a single deterministic pass across `override`, `additive_union`, `restricted_intersect`, and `locked_floor`.

![Tab 2 Resolution & Provenance Waterfall showing UK restricted_intersect payment narrowing](docs/screenshots/explorer-provenance.webp)

### 3. Static "Shadow-Transaction" Boundary Linter & Blast-Radius Matrix Diff (`src/guardrails/`, `src/diff/`)
- **Explanation Cost Scorer (Threshold = 20):** Flags rules disguising transaction code inside config and routes them via the Difference Triage matrix (`Plugin` vs `Domain Model` vs `Protocol`).
- **HTTP 200-OK Silent Failure Guard & 30-Cell Matrix Diff:** Simulates `(Market × Industry × Channel)` and rejects presentation overrides that drop mandatory contract fields (`price`, `currency`) without a protocol fallback.
- **Shared-Core Promotion Detector (`dce promote`):** Flags identical regional overrides duplicated across `>= 3` markets (`US`, `UK`, `SG` 24h refund window) and consolidates them into `global` core.

![Tab 3 Guardrails & Blast-Radius Matrix Diff catching a Silent 200-OK price field drop across all 15 web cells](docs/screenshots/guardrails-diff.webp)

### 4. Unpaywalled 10-State Release Governance & OpenFeature/OFREP Bridge (`src/release/`, `src/adapters/ofrep.ts`)
- Full 10-state machine included natively without enterprise paywalls:
  `Draft → Validating → PendingReview → Scheduled → Canary → Active → Deprecated → Archived` (+ `Rejected` / `RolledBack`).
- **Two-Person Distinct Approval:** High/critical changes require distinct `domain_owner` and `regional_lead` approvals (`domain_owner !== regional_lead`).
- **AI Agent Safety Boundary:** `--mcp` / `agent` actors can inspect provenance, compute diffs, and submit `Draft` proposals, but are physically blocked (`AGENT_APPROVAL_FORBIDDEN`) from approving or activating releases.
- **Canary Silent-200 Guardrails & Instant Rollback:** Restores the previous immutable `snapshot_hash` in O(1) on breach.
- **OpenFeature / OFREP v1 Export:** Emits standard OFREP single and bulk evaluation bundles without brittle node IDs.

### 5. MECE 4-Tab Bilingual Explorer (`docs/index.html`)
Served directly from `/docs` via GitHub Pages (with `.nojekyll`) in a GitOps Policy & Contract Spec theme (`#F6F8FA` diff canvas, `#312E81` indigo masthead, `#4F46E5` policy-diff accents), toggleable between **EN** and **中文** (`?lang=en|zh`), with a 1-click **CI PR Gate Snippet** modal:
1. **`?tab=overview`** — **Data Model & Real Cases**: Visual 4-part SVG data model diagram, interactive 30-second worked trace (*why UK checkout hides SEPA and COD without if-else*), and 3 verified real-world case cards with 1-click **Load Case in Resolver** buttons.
2. **`?tab=explorer`** — **Resolution & Provenance**: Single-context 4-layer snapshot, step-by-step **Provenance Waterfall**, **Product Contract DTO**, and **OFREP v1** JSON inspector.
3. **`?tab=guardrails`** — **Guardrails & Blast-Radius**: Unified rule editor + fault presets driving both the **30-cell Blast-Radius Matrix Diff** (with structured `-` / `+` diff cards) and the **Static Boundary Linter** (`Explanation Cost`, `Domain ACL`, `Shared-Core Promotion`).
4. **`?tab=release`** — **10-State Rollout & OFREP**: Interactive **10-State Governance** pipeline, two-person sign-offs, Canary silent-failure rollback, audit trail, and live **OFREP** export.

---

## GitOps PR Gate (`examples/github-action/dce-lint.yml`)

Drop [`examples/github-action/dce-lint.yml`](examples/github-action/dce-lint.yml) into your repository at `.github/workflows/dce-lint.yml` (or copy it in 1 click via **CI PR Gate Snippet** in the Explorer) to enforce 4-layer isolation, Domain ACLs, `Explanation Cost <= 20`, and Silent 200-OK contract checks on every pull request:

```bash
# Run strict schema, ACL, and Silent 200-OK verification against your config spec
npx dce lint --file examples/github-action/sample-rules.json --strict

# Simulate 30-cell Blast-Radius Matrix Diff before merging
npx dce diff --patch examples/github-action/sample-rules.json --json

# Zero-install CI invocation
npx --yes --package=domain-config-engine@^1.2.0 dce lint --file config/domain-rules.json --strict
```

---

## Quick Start

Requires **Node `24.18.0`** (`.node-version`).

```bash
git clone https://github.com/Liyuk/domain-config-engine.git
cd domain-config-engine
npm ci

# Typecheck, compile TypeScript, and run all 27 unit/CLI/MCP tests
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
