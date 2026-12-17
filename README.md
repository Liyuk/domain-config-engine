# domain-config-engine

**Keep Trade, Marketing, Funds & Commission decoupled — pass immutable contracts downstream and block cross-domain money leaks in CI before deploy.**

A zero-dependency **Node 24 + strict TypeScript** 4-domain configuration governance engine and bilingual **ZH/EN 4-Domain Coupling Workbench** (`Trade · Marketing · Funds · Commission` across `US / UK / JP / SG / ID` × `Web / iOS App`) with immutable pipeline contracts, integer-cent Unit Economics, CI PR guardrails, 30-cell blast-radius diffs, 10-state canary rollbacks, and OpenFeature/OFREP export.

[![CI](https://github.com/Liyuk/domain-config-engine/actions/workflows/ci.yml/badge.svg)](https://github.com/Liyuk/domain-config-engine/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-0f766e.svg)](LICENSE)
[![Node 24](https://img.shields.io/badge/Node-24.18.0-339933.svg)](.node-version)

[4-Domain Coupling Workbench (EN)](https://liyuk.github.io/domain-config-engine/?tab=overview&lang=en) · [四域逻辑耦合治理演练台 (中文)](https://liyuk.github.io/domain-config-engine/?tab=overview&lang=zh) · [中文文档 (README.zh-CN.md)](README.zh-CN.md) · [Competitive Landscape](docs/COMPETITIVE_LANDSCAPE.md) · [Project Story (ZH)](docs/PROJECT_STORY.md)

---

## Why This Exists

Multi-domain commerce platforms rarely fail because they lack a key-value store. They fail when **Trade** (tax, currency, refund window, COD ceiling), **Marketing** (coupons, subsidy split), **Funds** (payment rails, 3DS floor, T+N settlement hold), and **Commission** (creator payout formula, payout hold, clawback) mutate each other's invariants:

- Marketing enables a 20% platform-funded coupon while Commission still pays 15% on undiscounted `gross_pre_promo` GMV (**double bleed**).
- Trade opens a 14-day refund window or COD delivery while Commission unlocks creator payouts at `T+1` on `order_placed` (**bad-debt payout**).
- Marketing PRs edit `funds.settlement.hold_days` directly, or an experiment disables `clawback_on_refund` and weakens UK `3DS` floors (**cross-domain coupling breach**).

`domain-config-engine` (`v2.0.0`) prevents these failures with **zero runtime dependencies**:

1. **Immutable 4-Domain Pipeline (`evaluateDomainPipeline`):** Evaluates `① Trade (TradeQuoteContract) → ② Marketing (MarketingPromoContract) → ③ Funds (FundsSettlementContract) → ④ Commission (CommissionPayoutContract)` using exact **integer-cent math**, computing live Platform Unit Economics (`net_settled_cash - tax_remittance - processing_fee - platform_promo_subsidy - creator_commission = platform_net_margin_cents`).
2. **Cross-Domain Coupling Guardrails (`dce lint`):** Enforces Domain Write ACLs (`DCE_CROSS_DOMAIN_WRITE`), `DCE_MARGIN_DOUBLE_BLEED`, `DCE_PAYOUT_BEFORE_SETTLEMENT`, `DCE_CLAWBACK_RISK_UNPROTECTED`, `DCE_LOCKED_FLOOR_VIOLATION`, `DCE_STATUTORY_TAX_DISPLAY`, `DCE_SHADOW_TRANSACTION`, and `DCE_SILENT_200_CONTRACT_DROP`.
3. **Child Markets Can Subtract Rails Without Breaking Floors:** `restricted_intersect` lets `UK` drop `SEPA` from EU rails while blocking rogue additions (`crypto_voucher`), and `locked_floor` guarantees promo flags never weaken 3DS/KYC minimums.

![domain-config-engine v2.0.0 4-Domain Coupling Workbench (EN)](docs/screenshots/hero.webp)

![domain-config-engine v2.0.0 4-Domain Coupling Workbench with inline CI PR Gate Alert (ZH)](docs/screenshots/hero-zh.webp)

---

## Immutable 4-Domain Ownership & Data Model

Every configuration lookup evaluates a deterministic 3-axis contract:

`Scope Hierarchy (global → region → country → channel)` × `4 Isolated Layers (Capability / BusinessPolicy / Presentation / Orchestration)` × `4 Merge Strategies (override / additive_union / restricted_intersect / locked_floor)` → `Immutable 4-Domain Pipeline + Provenance + Domain Consumer DTO`

| Domain | Owns | Reads (Immutable) | Forbidden Writes |
|---|---|---|---|
| **① `trade` (交易域)** | Quote currency, statutory tax mode/bps, fulfillment SM (`online_preauth` / `cod_delivery_confirm`), refund window, COD cap | `RuntimeContext` | Marketing subsidy split, Funds T+N hold, Commission payout math |
| **② `marketing` (营销域)** | Promo discount %, stacking rules, subsidy split (`platform_100` / `merchant_50_50` / `merchant_100`), campaign banner | `TradeQuoteContract` | Statutory tax law, `funds.settlement.*`, Commission base formula |
| **③ `funds` (资金清结算域)** | Allowed payment rails (`restricted_intersect`), 3DS/KYC `locked_floor`, PSP fee bps, `T+N` settlement hold, net settled cash | `TradeQuoteContract` + `MarketingPromoContract` | Coupon discounts, creator affiliate rate, refund window duration |
| **④ `commission` (分佣分账域)** | Base formula (`net_after_promo_and_tax` vs `gross_pre_promo`), affiliate rate bps, payout hold/trigger, `clawback_on_refund` | `Trade` + `Marketing` + `Funds` contracts | Mutating tax basis, promo subsidy split, or 3DS security floor |

---

## Core Architecture & 4-Tab Workbench

### 1. Typed 4-Layer Isolated Registry & Domain ACLs (`src/layers/registry.ts`)
Every schema key declares `owning_domain` (`trade | marketing | funds | commission | operations | content`, plus legacy aliases), `layer` (`capability | business_policy | presentation | orchestration`), `merge_strategy`, `ttl_or_review_date`, `owner`, and `blast_radius` (`money | entitlement | safety | privacy | high_traffic | cosmetic`).
- `capability` keys are restricted to `boolean` enablement switches.
- `orchestration` keys are restricted to bounded `stage_list` pipelines (`orchestration.order.stages`).
- `presentation` keys are structurally blocked from pricing/settlement math keys.
- Domain ACLs (`assertDomainWriteAccess`) prevent `marketing` from writing `funds.*` or `trade.*` keys.

### 2. Single-Pass Inheritance + Immutable 4-Domain Pipeline (`src/resolver/`, `src/orchestration/pipeline.ts`)
Normalizes `(country, industry, channel, user_state, campaign_stage)` **once** into an immutable SHA-256 `RuntimeContext`, evaluates inheritance in a single deterministic pass, and runs `evaluateDomainPipeline(registry, rules, context, orderGrossUsd)` with integer-cent Unit Economics.

![Tab 2 Config Matrix & PR Diff showing 4-domain keys and UK restricted_intersect payment narrowing](docs/screenshots/explorer.webp)

### 3. Static Boundary & Coupling Linter (`src/guardrails/linter.ts`, `src/diff/blast-radius.ts`)
- **Cross-Domain Coupling Invariants:**
  - `DCE_MARGIN_DOUBLE_BLEED`: Blocks `platform_100` + `discount_pct >= 15` paired with `gross_pre_promo` commission, OR resolved `platform_net_margin_pct < 5`.
  - `DCE_PAYOUT_BEFORE_SETTLEMENT`: Blocks `commission.payout_hold_days < max(funds.settlement.hold_days, ceil(refund_hours / 24))` OR `cod` enabled with `payout_trigger = 'order_placed'`.
  - `DCE_CLAWBACK_RISK_UNPROTECTED`: Blocks `clawback_on_refund = false` with open refunds OR `trade.cod.max_order_usd > 150` while verification floor `< 2`.
- **Legacy Compatibility:** Cleanly lints both new `trade.* / marketing.* / funds.* / commission.*` schemas and legacy `commerce.*` specs.
- **Rule Complexity Budget (Threshold = 20), Silent 200-OK Guard & 30-Cell Matrix Diff:** Blocks shadow-transaction expressions and missing `price`/`currency` presentation contracts.
- **Shared-Core Promotion Detector (`dce promote`):** Flags identical regional overrides duplicated across `>= 3` markets and consolidates them into `global` core.

![Tab 3 CI Guardrails & Cross-Domain Rules catching DCE_MARGIN_DOUBLE_BLEED across 30 matrix cells](docs/screenshots/guardrails.webp)

### 4. Unpaywalled 10-State Release Governance & OpenFeature/OFREP Bridge (`src/release/`, `src/adapters/ofrep.ts`)
- Full 10-state machine included natively without enterprise paywalls:
  `Draft → Validating → PendingReview → Scheduled → Canary → Active → Deprecated → Archived` (+ `Rejected` / `RolledBack`).
- **Two-Person Distinct Approval:** High/critical changes require distinct `domain_owner` and `regional_lead` approvals (`domain_owner !== regional_lead`).
- **AI Agent Safety Boundary:** `--mcp` / `agent` actors can inspect provenance, compute diffs, and submit `Draft` proposals, but are physically blocked (`AGENT_APPROVAL_FORBIDDEN`) from approving or activating releases.
- **Canary Silent-200 Guardrails & Instant Rollback:** Restores the previous immutable `snapshot_hash` in O(1) on breach.
- **OpenFeature / OFREP v1 Export:** Emits standard OFREP single and bulk evaluation bundles without brittle node IDs.

### 5. Bilingual 4-Tab Workbench (`docs/index.html`)
Served directly from `/docs` via GitHub Pages (with `.nojekyll`), toggleable between **EN** and **中文** (`?lang=en|zh`), with a 1-click **CI PR Gate Snippet** modal:
1. **`?tab=overview`** — **4-Domain Coupling Workbench**: Pick `US / UK / JP / SG / ID`, `Web / iOS App`, `Standard Order / Holiday Promo + Creator Affiliate / COD High-Risk`, and `$100 / $250 / $500`; inspect the live **Trade → Marketing → Funds → Commission** contract cards + **Unit Economics** bar; trigger 4 real **Cross-Domain Coupling Faults** and revert in 1 click.
2. **`?tab=explorer`** — **Config Matrix & PR Diff**: All 27 typed keys across the 4 domains & 4 layers with step-by-step **Override Trace**, **Domain Consumer DTO**, and **OFREP v1** inspector.
3. **`?tab=guardrails`** — **CI Guardrails & Cross-Domain Rules**: Live JSON rule editor + 4-domain & structural presets driving both the **30-Cell Blast-Radius Diff** and **CI Guardrail Diagnostics (`dce lint`)**.
4. **`?tab=release`** — **Canary & Rollback Audit**: Interactive **10-State Governance** pipeline, two-person sign-offs, Canary silent-failure rollback, audit trail, and live **OFREP** export.

---

## GitOps PR Gate (`examples/github-action/dce-lint.yml`)

Drop [`examples/github-action/dce-lint.yml`](examples/github-action/dce-lint.yml) into your repository at `.github/workflows/dce-lint.yml` (or copy it in 1 click via **CI PR Gate Snippet** in the Workbench) to enforce 4-domain boundaries, coupling invariants, `Explanation Cost <= 20`, and Silent 200-OK checks on every pull request:

```bash
# Run strict 4-domain schema, ACL, coupling & Silent 200-OK verification
npx dce lint --file examples/github-action/sample-rules.json --strict

# Simulate 30-cell Blast-Radius Matrix Diff before merging
npx dce diff --patch examples/github-action/sample-rules.json --json

# Zero-install CI invocation
npx --yes --package=domain-config-engine@^2.0.0 dce lint --file config/domain-rules.json --strict
```

---

## Quick Start

Requires **Node `24.18.0`** (`.node-version`).

```bash
git clone https://github.com/Liyuk/domain-config-engine.git
cd domain-config-engine
npm ci

# Typecheck, compile TypeScript, and run all 34 unit/CLI/MCP tests
npm run typecheck
npm test

# Build standalone bilingual Workbench into docs/index.html
npm run build:demo
```

### CLI Commands (`bin/dce.mjs`)

```bash
# Resolve UK Web configuration and export clean Trade domain contract DTO
node bin/dce.mjs resolve --country UK --channel web --contract trade

# Inspect cell-level provenance waterfall in JSON
node bin/dce.mjs resolve --country UK --channel web --key funds.payment.allowed_methods --explain

# Lint baseline, a rules file, or cross-domain coupling fault injections
node bin/dce.mjs lint --scenario baseline
node bin/dce.mjs lint --file examples/github-action/sample-rules.json --strict
node bin/dce.mjs lint --scenario double_bleed
node bin/dce.mjs lint --scenario payout_before_settlement

# Simulate 30-cell Blast-Radius Matrix Diff for a Silent 200-OK failure
node bin/dce.mjs diff --scenario silent_200

# Detect and promote >=3 market identical regional overrides
node bin/dce.mjs promote
node bin/dce.mjs promote --key trade.refund.auto_approve_window_hours

# Step through 10-state governance lifecycle (or simulate canary silent-200 rollback)
node bin/dce.mjs release --scenario uk_bnpl_rollout
node bin/dce.mjs release --scenario uk_bnpl_rollout --canary-fail

# Export OpenFeature / OFREP v1 evaluation JSON
node bin/dce.mjs ofrep-export --country JP --channel app

# Start read + Draft-proposal-only MCP stdio server
node bin/dce.mjs --mcp
```

---

## Real-World Industry Case Studies & Competitive Comparison

- Verified case presets (`Shopify Markets`, `Knight Capital / Slack / LaunchDarkly / Flagsmith`, `US / UK / JP / ID / DE / SG Multi-Market Compliance`) live in [`src/demo/cases.ts`](src/demo/cases.ts).
- Full competitive comparison (`LaunchDarkly`, `Statsig`, `Shopify Markets`, `Unleash / Flagsmith / Flipt`, `OPA / CUE`) lives in [docs/COMPETITIVE_LANDSCAPE.md](docs/COMPETITIVE_LANDSCAPE.md).

---

## Contributing, Security & License

- **Contributing:** See [CONTRIBUTING.md](CONTRIBUTING.md) and [`AGENTS.md`](AGENTS.md) for invariants and verification commands.
- **Security:** Report ACL, `locked_floor`, agent-boundary, or XSS issues privately via [SECURITY.md](SECURITY.md).
- **License:** MIT © 2026 Liyuk. See [LICENSE](LICENSE).
