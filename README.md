# domain-config-engine

**4-layer business-domain configuration engine with single-pass market inheritance provenance, static shadow-transaction boundary linting, unpaywalled 10-state release governance, and OpenFeature/OFREP export.**

[![CI](https://github.com/Liyuk/domain-config-engine/actions/workflows/ci.yml/badge.svg)](https://github.com/Liyuk/domain-config-engine/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-0f766e.svg)](LICENSE)
[![Node 24](https://img.shields.io/badge/Node-24.18.0-339933.svg)](.node-version)

[Live Interactive 4-Tab Explorer (Seed = 20261214)](https://liyuk.github.io/domain-config-engine/) · [中文文档 (README.zh-CN.md)](README.zh-CN.md) · [Competitive Landscape](docs/COMPETITIVE_LANDSCAPE.md) · [Project Story (ZH)](docs/PROJECT_STORY.md)

---

## Why This Exists

Multi-country, multi-domain platforms rarely fail because they lack a key-value store. They fail because the same `country`, `channel`, `industry`, and `user_state` conditions get reinterpreted independently across pages, search, commerce, and growth until rules fork silently and nobody can predict the blast radius of a single JSON edit.

`domain-config-engine` implements an opinionated architecture in **Node 24 + strict TypeScript** with **zero runtime dependencies** and a **zero-CDN static Explorer**:

1. **Flat JSON buckets blur four distinct responsibilities.** Feature-flag tools treat a UI badge toggle, a payment rail restriction, a fraud verification floor, and a checkout orchestration sequence as the same undifferentiated primitive.
2. **Child markets need subtraction and safety floors.** Shopify Markets pioneered market context separation, yet documented that child markets cannot cleanly subtract parent catalog allowlists — and flat flag tools offer neither per-field merge semantics nor line-by-line provenance.
3. **Bad config causes "HTTP 200-OK Silent Business Failures."** Dropping a required `price` field from a web product card leaves API responses at HTTP 200 OK while revenue silently vanishes — and enterprise approval/canary guardrails are routinely paywalled behind `$75/seat/mo` or `$250+/mo` tiers.

![domain-config-engine 4-Layer Provenance Explorer showing UK restricted_intersect payment narrowing](docs/screenshots/hero.webp)

---

## Core Architecture & 5 Differentiators

### 1. Typed 4-Layer Isolated Registry & Domain ACLs (`src/layers/registry.ts`)
Every schema key declares `owning_domain` (`commerce | search | growth | operations | content`), `layer` (`capability | business_policy | presentation | orchestration`), `merge_strategy`, `ttl_or_review_date`, `owner`, and `blast_radius` (`money | entitlement | safety | privacy | high_traffic | cosmetic`).
- `capability` keys are restricted to `boolean` enablement switches.
- `orchestration` keys are restricted to bounded `stage_list` pipelines.
- `presentation` keys are structurally blocked from pricing/settlement math keys.
- Domain ACLs (`assertDomainWriteAccess`) prevent `growth` from writing `commerce.*` keys.

### 2. Single-Pass Multi-Dimensional Inheritance + Cell-Level Provenance (`src/resolver/`)
Normalizes `(country, industry, channel, user_state, campaign_stage)` **once** into an immutable SHA-256 `RuntimeContext` and evaluates `default -> global -> region (na/apac/eu) -> country (US/UK/JP/ID/SG) -> channel (app/web)` in a single deterministic pass across four explicit merge strategies:
- **`override`**: Most specific matching node wins (e.g., currency, tax display mode).
- **`additive_union`**: Child accumulates parent items (e.g., legal & privacy disclosures).
- **`restricted_intersect`**: Child markets can **subtract** items from parent allowlists (solving Shopify Markets' child-cannot-subtract gap, e.g., UK subtracting `sepa` from EU rails) while **blocking unauthorized expansions**.
- **`locked_floor`**: Enforces global/compliance minimums (`commerce.fraud.verification_floor = 2`) that child markets or campaign experiments can strengthen (`JP = 3`) but never weaken.

Every resolved cell returns exact `sourceProvenance` (`winning_scope`, `merge_trace`, `shadowed_values`, `lock_reason`, `blocked_additions`), while `projectToDomainConsumer()` strips internal rule/node IDs so application code never couples to unstable hierarchy identifiers.

### 3. Static "Shadow-Transaction" Boundary Linter & Shared-Core Promoter (`src/guardrails/linter.ts`)
- **Explanation Cost Scorer (Threshold = 20):** Flags rules disguising transaction code inside config (nested conditionals, cross-domain coupling, coupled fields, inline arithmetic/expressions) and routes them via the Difference Triage matrix (`Plugin` vs `Domain Model` vs `Protocol`).
- **HTTP 200-OK Silent Failure Guard:** Simulates the `(Market × Industry × Channel)` matrix and rejects presentation overrides that drop mandatory contract fields (`price`, `currency`) without a protocol fallback, intersect payment supply down to zero, or bypass orchestration ordering.
- **Shared-Core Promotion Detector (`dce promote`):** Flags identical regional overrides duplicated across `>= 3` markets (e.g., `24h` refund window across `US`, `UK`, `SG`) and consolidates them into `global` core.

![Blast-Radius Matrix Diff catching a Silent 200-OK price field drop across all 15 web cells](docs/screenshots/blast-radius-diff.webp)

![Static Shadow-Transaction Boundary Linter rejecting Explanation Cost 48/20 and surfacing Shared-Core Promotions](docs/screenshots/boundary-linter.webp)

### 4. Unpaywalled 10-State Release Governance & OpenFeature/OFREP Bridge (`src/release/`, `src/adapters/ofrep.ts`)
- Full 10-state machine included natively without enterprise paywalls:
  `Draft → Validating → PendingReview → Scheduled → Canary → Active → Deprecated → Archived` (+ `Rejected` / `RolledBack`).
- **Two-Person Distinct Approval:** High/critical changes (`money | entitlement | safety | privacy | high_traffic`) require distinct `domain_owner` and `regional_lead` approvals (`domain_owner !== regional_lead`).
- **AI Agent Safety Boundary:** `--mcp` / `agent` actors can read provenance, compute diffs, and submit `Draft` proposals, but are physically blocked (`AGENT_APPROVAL_FORBIDDEN`) from approving or activating releases.
- **Canary Silent-200 Guardrails & Instant Rollback:** Canary checks `http_5xx_rate`, `silent_200_price_drops`, `attribution_drop_pct`, and `entitlement_mismatches`, deterministically restoring the previous immutable `snapshot_hash` in O(1) on breach.
- **OpenFeature / OFREP v1 Export:** Emits standard OFREP single and bulk evaluation bundles without brittle node IDs.

### 5. Interactive Zero-CDN 4-Tab Explorer (`docs/index.html`)
Served directly from `/docs` via GitHub Pages (with `.nojekyll`):
1. `?tab=explorer` — Pick any `(Market × Channel × Industry × UserState × Domain)` to inspect 4-layer config, step-by-step **Provenance Waterfall**, **Product Contract DTO**, and **OFREP v1** JSON.
2. `?tab=diff` — Edit regional rules live or inject faults to inspect the **30-cell Blast-Radius Matrix Diff**.
3. `?tab=linter` — Test **Shadow-Transaction** formulas, **Explanation Cost** scores, **Cross-Domain ACL** blocks, and **Shared-Core Promotion**.
4. `?tab=release` — Step changes interactively through all **10 Governance States**, two-person sign-offs, Canary silent-failure rollback, and live **OFREP** export.

---

## Quick Start

Requires **Node `24.18.0`** (`.node-version`).

```bash
git clone https://github.com/Liyuk/domain-config-engine.git
cd domain-config-engine
npm ci

# Typecheck, compile TypeScript, and run all 23 unit/CLI/MCP tests
npm run typecheck
npm test

# Build standalone zero-CDN Explorer into docs/index.html
npm run build:demo
```

### CLI Commands (`bin/dce.mjs`)

```bash
# Resolve UK Web configuration and export clean Commerce domain contract DTO
node bin/dce.mjs resolve --country UK --channel web --contract commerce

# Inspect cell-level provenance waterfall in JSON
node bin/dce.mjs resolve --country UK --channel web --key commerce.payment.allowed_methods --explain

# Lint baseline vs. shadow-transaction fault injection
node bin/dce.mjs lint --scenario baseline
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

## License

MIT © 2026 Liyuk. See [LICENSE](LICENSE).
