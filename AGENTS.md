# Repository Contract for People and Coding Agents (`domain-config-engine`)

This repository implements a 4-layer business-domain configuration engine, single-pass multi-dimensional inheritance & provenance resolver, static shadow-transaction boundary linter, unpaywalled 10-state governance machine, and OpenFeature/OFREP export bridge in Node 24 + strict TypeScript with zero runtime dependencies.

## Engineering & Integrity Invariants

1. **Strict 4-Layer Semantic Isolation (`src/layers/registry.ts`):**
   - Every schema key MUST declare `owning_domain` (`commerce | search | growth | operations | content`), `layer` (`capability | business_policy | presentation | orchestration`), `merge_strategy`, `ttl_or_review_date`, `owner`, and `blast_radius` (`money | entitlement | safety | privacy | high_traffic | cosmetic`).
   - `capability` keys MUST be `boolean` (enablement only). `orchestration` keys MUST be `stage_list` (bounded stage names). `presentation` keys MUST NEVER encode pricing formulas, inventory mutations, or settlement math.
   - Domain write ACLs reject cross-domain overrides (`author_domain !== owning_domain`).

2. **Single-Pass Inheritance & Node-ID Isolation (`src/resolver/`):**
   - Resolve `(country, industry, channel, user_state, campaign_stage)` ONCE into an immutable SHA-256 `RuntimeContext`.
   - Enforce all 4 merge strategies deterministically (`override`, `additive_union`, `restricted_intersect`, `locked_floor`).
   - `restricted_intersect` allows child markets to subtract parent allowlist items and blocks/logs unauthorized expansions. `locked_floor` prevents child markets or experiments from weakening parent safety/compliance floors.
   - Downstream consumers (`projectToDomainConsumer` and `ofrep.ts`) MUST NEVER receive internal rule/node IDs — only typed values, `context_hash`, `effective_owner`, and lock metadata.

3. **Static Shadow-Transaction Boundary Linter (`src/guardrails/linter.ts`):**
   - Reject configurations with `Explanation Cost > 20`, arithmetic/imperative transaction expressions in config, HTTP 200-OK Silent Failure contract drops (e.g., dropping mandatory `price`/`currency` from `presentation.product_card.fields` without fallback), cross-domain writes, missing owners/TTLs, or raw request attribute reads.
   - Surface identical regional overrides recurring across `>= 3` markets via `detectSharedCorePromotions`.

4. **Unpaywalled 10-State Governance & Agent Safety Boundary (`src/release/state-machine.ts`, `src/cli/mcp.ts`):**
   - Enforce the full 10-state machine (`Draft | Validating | PendingReview | Scheduled | Canary | Active | Deprecated | Archived | Rejected | RolledBack`) with two-person distinct approval (`domain_owner !== regional_lead`) for `high`/`critical` risk releases.
   - AI agents (`--mcp` or `actor.type === 'agent'`) may inspect provenance, run `lint`/`diff`, and submit `Draft` proposals ONLY. Autonomous agent approval (`PendingReview -> Scheduled`) or promotion to `Active` is strictly prohibited (`AGENT_APPROVAL_FORBIDDEN`).

## Verification Commands

- `npm run typecheck` — strict `tsc --noEmit` across `src/`, `web/`, and `tests/`.
- `npm test` — builds TypeScript (`npm run build`) and runs `node --test dist/tests/*.test.js`.
- `npm run build:demo` — builds standalone zero-CDN Explorer into `docs/index.html` + `docs/.nojekyll`.
