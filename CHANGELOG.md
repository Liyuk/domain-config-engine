# Changelog

All notable changes to `domain-config-engine` are documented in this file.

## [2.0.0] - 2026-12-17

### Added
- **Immutable 4-Domain Contract Pipeline (`src/orchestration/pipeline.ts`, `src/types.ts`, `src/index.ts`):**
  - Expanded `DomainName` with `'trade' | 'marketing' | 'funds' | 'commission'` as primary domains while preserving legacy domain names for backward compatibility.
  - Added `evaluateDomainPipeline(registry, rules, context, orderGrossUsd = 200)` using exact integer-cent math across sequential immutable contracts: `TradeQuoteContract` → `MarketingPromoContract` → `FundsSettlementContract` → `CommissionPayoutContract`, computing Platform Unit Economics (`net_settled_cash - tax_remittance - processing_fee - platform_promo_subsidy - creator_commission = platform_net_margin_cents` and `platform_net_margin_pct`).
- **3 Cross-Domain Coupling Invariants (`src/guardrails/linter.ts`):**
  - Added `DCE_MARGIN_DOUBLE_BLEED`, `DCE_PAYOUT_BEFORE_SETTLEMENT`, and `DCE_CLAWBACK_RISK_UNPROTECTED` evaluated across matrix contexts alongside existing ACL, `locked_floor`, `Explanation Cost <= 20`, Silent 200-OK, statutory tax display, and COD risk ceiling checks, with clean compatibility for legacy `commerce.*` specs.
- **4-Domain Registry, Scenarios & Fault Presets (`src/demo/dataset.ts`, `tests/pipeline-and-coupling.test.ts`):**
  - Re-centered `DEFAULT_SCHEMA_KEYS` & `DEFAULT_RULES` around `trade.*`, `marketing.*`, `funds.*`, `commission.*`, `presentation.*`, and `orchestration.order.stages` across `US / UK / JP / SG / ID` × `Web / iOS App` × `Standard Order / Holiday Promo + Creator Affiliate / COD High-Risk`.
  - Added 6 new pipeline & coupling unit tests (34 total passing tests across 7 suites).

### Changed
- **4-Domain Coupling Workbench (`web/src/overview.ts`, `web/src/app.ts`, `web/src/styles.css`, `src/demo/i18n.ts`):**
  - Redesigned Tab 1 (`?tab=overview`) into the interactive **4-Domain Coupling Workbench** (`① Trade → ② Marketing → ③ Funds → ④ Commission`), featuring a live **Platform Unit Economics / Net Margin Bar**, 4 one-click **Cross-Domain Coupling Fault Triggers**, inline CI PR Gate Alerts, a **Domain Ownership Matrix**, and a 4-layer config waterfall with 1-line `evaluateDomainPipeline(...)` SDK call.
  - Aligned Tabs 2–4, `examples/github-action/sample-rules.json`, `examples/github-action/dce-lint.yml`, `src/cli/main.ts`, `src/cli/mcp.ts`, `README.md`, `README.zh-CN.md`, `docs/PROJECT_STORY.md`, and `docs/screenshots/{hero,hero-zh,explorer,guardrails}.{png,webp}` to `v2.0.0`.

## [1.3.0] - 2026-12-17

### Added
- **5-Second Multi-Country Checkout Workbench (`web/src/overview.ts`, `web/src/styles.css`):**
  - Replaced abstract architecture essays on Tab 1 (`?tab=overview`, **Live Checkout Sandbox / 多国结账演练台**) with a LaunchDarkly + Stripe + Shopify Markets style interactive checkout workbench anchored by a 1-line problem hook (*"Stop scattering `if (country === 'JP' && app === 'ios')` across code — preview exact checkout rules per market and block bad config PRs before deploy."*).
  - **Left Column Controls & Fault Injection:** Country pills (`US / UK / JP / SG / ID`), Channel pills (`Web / iOS App`), Customer Tier (`Standard / VIP`), `Black Friday / Promo Override` switch, and 3 one-click **"Try Breaking Production" (`故意改坏试一试`)** buttons (`Skip 3DS in UK/EU`, `Hide Tax Total in Japan`, `Raise ID Cash-on-Delivery Limit Without KYC`) that trigger an inline **CI PR Gate Alert** with exact violated invariant, affected matrix traffic %, and 1-click **Revert Safe Config**.
  - **Right Column Live Mini Checkout Card:** Realistic localized checkout preview rendered live from the engine (`USD / GBP / JPY / SGD / IDR`, `tax_exclusive` vs `tax_inclusive 税込` formatting, clickable payment rails including `Konbini` / `PayNow` / `COD`, 3DS/KYC floor & Face ID biometric badges, and localized legal receipt footer).
  - **Bottom 4-Layer Waterfall Trace:** Visual `Global Default → Country/Region → Channel Surface → Temp Override` breakdown showing only changed keys in plain labels + a 1-line `resolveConfig(...)` SDK snippet.
- **Statutory Tax & COD Risk Ceiling Guardrails (`src/guardrails/linter.ts`, `src/demo/dataset.ts`):**
  - Added `commerce.cod.max_order_idr` schema key, `paynow` support for Singapore, VIP/Black Friday facet rules, and static linter guardrails `DCE_STATUTORY_TAX_DISPLAY` and `DCE_RISK_CEILING_EXCEEDED` (verified in `tests/linter-and-diff.test.ts`).

### Changed
- **Concrete E-Commerce & Billing Copy Across All 4 Tabs (`src/demo/i18n.ts`, `web/src/app.ts`):**
  - Refactored bilingual EN/ZH copy across `Live Checkout Sandbox`, `Config Matrix & PR Diff`, `CI Guardrails & Schema Rules`, and `Canary & Rollback Audit` to plain e-commerce/billing examples while preserving all core resolver, linter, blast-radius diff, release state-machine, OFREP, CLI, and MCP contracts.
  - Bumped version references to `1.3.0` across `package.json`, `src/cli/main.ts`, `web/src/pr-gate.ts`, `examples/github-action/`, `.github/ISSUE_TEMPLATE/bug-report.yml`, and refreshed `docs/screenshots/{hero,hero-zh,explorer,guardrails}.{png,webp}`.

## [1.2.0] - 2026-12-17

### Added
- **Copyable GitOps PR Gate (`examples/github-action/dce-lint.yml`, `examples/github-action/sample-rules.json`, `web/src/pr-gate.ts`):**
  - Added a ready-to-drop GitHub Actions workflow (`dce-lint.yml`) that runs strict `dce lint --strict`, 30-cell `dce diff` Silent 200-OK contract checks, and `dce promote` candidate reporting on pull requests, publishing a Markdown scorecard to `$GITHUB_STEP_SUMMARY`.
  - Added a 1-click **"CI PR Gate Snippet / 复制 PR 门禁配置"** button and accessible bilingual modal in the Explorer masthead and Tab 3 Linter header to copy both `examples/github-action/dce-lint.yml` and `npx dce lint` CLI commands.
- **Open-Source Governance & Clean Packaging (`CONTRIBUTING.md`, `SECURITY.md`, `.github/ISSUE_TEMPLATE/`):**
  - Added tailored `CONTRIBUTING.md`, `SECURITY.md`, and structured GitHub issue templates (`bug-report.yml`, `new-industry-case.yml`, `config.yml`).
  - Updated `package.json` to `1.2.0`, included `examples/` in `"files"`, corrected `"main"`/`"types"`/`"exports"` to `./dist/src/index.{js,d.ts}`, and split `tsconfig.test.json` (`dist-tests/`) from `tsconfig.build.json` so `dist/` ships zero test files.

### Changed
- **GitOps Policy & Contract Spec Visual Redesign (`web/src/styles.css`, `web/src/app.ts`):**
  - Redesigned the Explorer with a clean GitHub-diff neutral canvas (`#F6F8FA`), deep indigo (`#312E81`) masthead and tab accents, crisp violet (`#4F46E5`) policy-diff highlights, structured `-` / `+` diff chips, and single-row masthead controls.
  - Removed `(Seed = 20261214)` / `(种子 = 20261214)` and redundant `Zero external CDN` clutter from header/subtitle chrome while preserving full EN/ZH bilingual parity (`?lang=zh|en` and `中文 / EN`).

## [1.1.0] - 2026-12-14

### Added
- **Strict MECE 4-Tab Interactive Explorer (`docs/index.html`, `web/src/`):**
  - **Tab 1 · Data Model & Real Cases (`?tab=overview`):** Adds a crisp 4-part Visual Data Model SVG diagram (`Scope Hierarchy × 4 Isolated Layers × 4 Merge Strategies → Provenance + Product Contract DTO`), an interactive 30-second live worked trace (*"Why does UK checkout hide SEPA and COD without a single country if-else?"*), and 3 verified real-world industry case study cards with 1-click **"Load Case in Resolver"** actions and a 5-market payment/minor-unit/tax/statutory matrix.
  - **Tab 2 · Resolution & Provenance (`?tab=explorer`):** Single-pass 4-layer snapshot with cell-level provenance waterfall, Product Contract DTO, and OFREP v1 Flag inspector.
  - **Tab 3 · Guardrails & Blast-Radius (`?tab=guardrails`):** Consolidates the 30-cell `(Market × Industry × Channel)` Blast-Radius Matrix Diff and the Static "Shadow-Transaction" Boundary Linter (`dce lint`, Explanation Cost scorer, Shared-Core Promotion detector) in one MECE workspace.
  - **Tab 4 · 10-State Rollout & OFREP (`?tab=release`):** Unpaywalled 10-state release machine, two-person approval, Canary silent-200 guardrails, instant rollback, and live OFREP bulk export.
- **Full ZH/EN Bilingual UI (`?lang=zh|en` + `中文 / EN` toggle):** Complete localization in `src/demo/i18n.ts` covering all 4 tabs, the visual SVG data model, worked example, 3 real-world case cards, KPI cards, table headers, provenance step notes, linter diagnostics, rollout notices, and audit trail notes.
- **Verified Real Industry Case Corpus (`src/demo/cases.ts`):** Codifies verified facts and source citations for Shopify Markets inheritance, Knight Capital / Slack / LaunchDarkly / Flagsmith flag-sprawl governance, and US/UK/JP/ID/EU-DE/SG multi-market payment, minor-unit, tax, and statutory compliance floors.
- **Test & Screenshot Coverage (`tests/cases-and-i18n.test.ts`):** Added unit verification for all 3 industry case presets and EN/ZH i18n parity, plus refreshed hero (EN & ZH), explorer provenance, and guardrails diff screenshots.

## [1.0.0] - 2026-12-14

### Added
- **Typed 4-Layer Isolated Schema Registry & Domain ACLs (`src/layers/registry.ts`):** Separates `Capability`, `BusinessPolicy`, `Presentation`, and `Orchestration` across `Commerce`, `Search`, `Growth`, `Operations`, and `Content`, enforcing ownership ACLs, mandatory `ttl_or_review_date`, `blast_radius` risk escalation, and layer invariants.
- **Single-Pass Multi-Dimensional Inheritance Engine & Provenance (`src/resolver/`):** Normalizes `(country, industry, channel, user_state, campaign_stage)` once into an immutable SHA-256 `RuntimeContext` and resolves `global -> region -> country -> channel` across 4 merge strategies (`override`, `additive_union`, `restricted_intersect` solving Shopify's child-cannot-subtract gap, and `locked_floor`) with cell-level provenance and node-ID isolation (`projectToDomainConsumer`).
- **Static "Shadow-Transaction" Boundary Linter (`src/guardrails/linter.ts`):** Computes per-rule Explanation Cost scores (threshold 20), rejects transaction expressions in config, flags HTTP 200-OK Silent Business Failures (missing mandatory `price`/`currency` without protocol fallback, zero-supply payment intersections, orchestration bypasses), blocks cross-domain writes, flags raw attribute re-interpretation, and detects `>= 3` market duplicate overrides via `detectSharedCorePromotions` / `promoteSharedCore`.
- **Blast-Radius Matrix Diff (`src/diff/blast-radius.ts`):** Simulates proposed rule sets across 30 deterministic `(Market × Industry × Channel)` cells (`US / UK / JP / ID / SG` × `retail / digital_goods / b2b` × `app / web`).
- **Unpaywalled 10-State Release Governance & OpenFeature/OFREP Bridge (`src/release/state-machine.ts`, `src/adapters/ofrep.ts`):** Implements `Draft -> Validating -> PendingReview -> Scheduled -> Canary -> Active -> Deprecated -> Archived` (+ `Rejected` / `RolledBack`), distinct two-person approval (`domain_owner !== regional_lead`), AI agent non-approval enforcement, Canary HTTP-200 silent failure guardrails, O(1) deterministic snapshot rollback, and OFREP v1 JSON export.
- **CLI & Read/Proposal-Only MCP Server (`bin/dce.mjs`, `src/cli/`):** `resolve`, `lint`, `diff`, `promote`, `release`, `ofrep-export`, `build-demo`, and `--mcp`.
- **Interactive Zero-CDN 4-Tab Explorer (`docs/index.html`):** Built cleanly from strict browser TypeScript (`web/src/app.ts`) using deterministic `Seed = 20261214`.
