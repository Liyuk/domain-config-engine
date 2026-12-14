# Changelog

All notable changes to `domain-config-engine` are documented in this file.

## [1.0.0] - 2026-12-14

### Added
- **Typed 4-Layer Isolated Schema Registry & Domain ACLs (`src/layers/registry.ts`):** Separates `Capability`, `BusinessPolicy`, `Presentation`, and `Orchestration` across `Commerce`, `Search`, `Growth`, `Operations`, and `Content`, enforcing ownership ACLs, mandatory `ttl_or_review_date`, `blast_radius` risk escalation, and layer invariants.
- **Single-Pass Multi-Dimensional Inheritance Engine & Provenance (`src/resolver/`):** Normalizes `(country, industry, channel, user_state, campaign_stage)` once into an immutable SHA-256 `RuntimeContext` and resolves `global -> region -> country -> channel` across 4 merge strategies (`override`, `additive_union`, `restricted_intersect` solving Shopify's child-cannot-subtract gap, and `locked_floor`) with cell-level provenance and node-ID isolation (`projectToDomainConsumer`).
- **Static "Shadow-Transaction" Boundary Linter (`src/guardrails/linter.ts`):** Computes per-rule Explanation Cost scores (threshold 20), rejects transaction expressions in config, flags HTTP 200-OK Silent Business Failures (missing mandatory `price`/`currency` without protocol fallback, zero-supply payment intersections, orchestration bypasses), blocks cross-domain writes, flags raw attribute re-interpretation, and detects `>= 3` market duplicate overrides via `detectSharedCorePromotions` / `promoteSharedCore`.
- **Blast-Radius Matrix Diff (`src/diff/blast-radius.ts`):** Simulates proposed rule sets across 30 deterministic `(Market × Industry × Channel)` cells (`US / UK / JP / ID / SG` × `retail / digital_goods / b2b` × `app / web`).
- **Unpaywalled 10-State Release Governance & OpenFeature/OFREP Bridge (`src/release/state-machine.ts`, `src/adapters/ofrep.ts`):** Implements `Draft -> Validating -> PendingReview -> Scheduled -> Canary -> Active -> Deprecated -> Archived` (+ `Rejected` / `RolledBack`), distinct two-person approval (`domain_owner !== regional_lead`), AI agent non-approval enforcement, Canary HTTP-200 silent failure guardrails, O(1) deterministic snapshot rollback, and OFREP v1 JSON export.
- **CLI & Read/Proposal-Only MCP Server (`bin/dce.mjs`, `src/cli/`):** `resolve`, `lint`, `diff`, `promote`, `release`, `ofrep-export`, `build-demo`, and `--mcp`.
- **Interactive Zero-CDN 4-Tab Explorer (`docs/index.html`):** Built cleanly from strict browser TypeScript (`web/src/app.ts`) using deterministic `Seed = 20261214`.
