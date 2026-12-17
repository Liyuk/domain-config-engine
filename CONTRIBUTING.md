# Contributing to `domain-config-engine`

Thank you for helping improve `domain-config-engine`! This repository enforces strict architectural boundaries across configuration layers, inheritance provenance, static boundary linting, and release governance.

## Prerequisites

- **Node.js `24.18.0`** (see `.node-version`)
- **Zero runtime dependencies** invariant in `package.json` (`"dependencies": {}`)

```bash
git clone https://github.com/Liyuk/domain-config-engine.git
cd domain-config-engine
npm ci
```

## Architecture & Non-Negotiable Invariants

Before submitting code, schema keys, or new industry cases, verify your change upholds the contract in [`AGENTS.md`](AGENTS.md):

1. **4-Layer Isolation (`src/layers/registry.ts`):**
   - Every schema key must declare `owning_domain`, `layer`, `merge_strategy`, `ttl_or_review_date`, `owner`, and `blast_radius`.
   - `capability` keys accept `boolean` only; `orchestration` keys accept bounded `stage_list` pipelines only; `presentation` keys must never carry pricing or settlement math.
2. **Single-Pass Inheritance & Node-ID Isolation (`src/resolver/`):**
   - `RuntimeContext` is normalized once into a SHA-256 `context_hash`.
   - `projectToDomainConsumer()` and `src/adapters/ofrep.ts` must never expose internal rule or node IDs.
3. **Static Boundary Linter (`src/guardrails/linter.ts`):**
   - Keep `Explanation Cost <= 20`, enforce Domain ACLs, and catch HTTP 200-OK Silent Business Failures before Canary.
4. **10-State Governance & Agent Safety Boundary (`src/release/state-machine.ts`, `src/cli/mcp.ts`):**
   - High/critical changes require distinct two-person approval (`domain_owner !== regional_lead`).
   - AI agents (`--mcp` or `actor.type === 'agent'`) are strictly capped at read + `Draft` proposal submission (`AGENT_APPROVAL_FORBIDDEN`).

## Adding a Verified Industry Case

If you are contributing a new multi-market / multi-domain case study to `src/demo/cases.ts`:

1. Ground the failure mode or constraint in primary, publicly verifiable sources (official API docs, statutory texts, or engineering postmortems).
2. Map the case to concrete schema keys, merge strategies (`override`, `additive_union`, `restricted_intersect`, `locked_floor`), and a `resolver_target` that resolves cleanly against the engine.
3. Provide full English and Chinese (`*_en` and `*_zh`) copy in `src/demo/cases.ts` and `src/demo/i18n.ts`.
4. Add unit assertions in `tests/cases-and-i18n.test.ts`.

## Verification Checklist

Run all checks locally before opening a pull request:

```bash
npm run typecheck
npm test
npm run build:demo
npm pack --dry-run
```

If you modified `web/src/` or `src/demo/`, rebuild `docs/index.html` with `npm run build:demo` and commit the updated bundle (CI runs `git diff --exit-code docs/index.html`). Also validate the browser UI in both EN (`?lang=en`) and ZH (`?lang=zh`) with zero console or page errors.

You can also validate your ruleset with the ready-to-drop PR Gate workflow in [`examples/github-action/dce-lint.yml`](examples/github-action/dce-lint.yml).
