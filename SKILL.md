---
name: domain-config-engine
description: Use when resolving multi-market 4-layer business-domain configs with provenance, auditing for shadow-transaction logic and Silent 200-OK failures, detecting >=3 market shared-core promotions, stepping changes through 10-state governance, or exporting OpenFeature/OFREP bundles.
---

# `domain-config-engine` (`dce`) Skill

A 4-layer business-domain configuration engine, inheritance provenance resolver, static shadow-transaction boundary linter, and unpaywalled 10-state release governance CLI + read/proposal-only MCP server.

## Hard Non-Goals & Agent Boundaries

1. Never use `dce --mcp` or `actor.type: "agent"` to approve `PendingReview -> Scheduled` or promote releases to `Active` — human Domain Owner + Regional Lead two-person sign-off is mandatory for `high`/`critical` changes.
2. Never put pricing formulas, inventory mutations, or imperative loops inside `presentation` or `orchestration` config rules (`DCE_SHADOW_TRANSACTION` / `Explanation Cost > 20`).
3. Never weaken `locked_floor` compliance/fraud floors or inject unauthorized items into `restricted_intersect` allowlists.
4. Never leak raw internal market/rule node IDs into product consumer code — consume `DomainConsumerContract` or `OFREP v1` output keyed by `context_hash`.

## Core CLI Workflows

```bash
# 1. Resolve 4-layer config with full provenance or isolated Domain Consumer DTO
node bin/dce.mjs resolve --country UK --channel web --explain
node bin/dce.mjs resolve --country UK --channel web --contract commerce

# 2. Run static shadow-transaction & explanation-cost linter
node bin/dce.mjs lint --scenario baseline --json
node bin/dce.mjs lint --scenario shadow_tx

# 3. Compute 30-cell Blast-Radius Matrix Diff (Market x Industry x Channel)
node bin/dce.mjs diff --scenario silent_200

# 4. Detect & promote >=3 market identical regional overrides to global core
node bin/dce.mjs promote
node bin/dce.mjs promote --key commerce.refund.auto_approve_window_hours

# 5. Step change through 10-state release governance & Canary HTTP-200 guardrails
node bin/dce.mjs release --scenario uk_bnpl_rollout
node bin/dce.mjs release --scenario uk_bnpl_rollout --canary-fail

# 6. Export OpenFeature / OFREP v1 evaluation bundle
node bin/dce.mjs ofrep-export --country JP --channel app

# 7. Start read + Draft-proposal-only MCP stdio server
node bin/dce.mjs --mcp
```

## MCP Tools (`--mcp`)

- `dce_resolve_context` (read-only)
- `dce_lint_rules` (read-only)
- `dce_blast_radius_diff` (read-only)
- `dce_ofrep_export` (read-only)
- `dce_propose_draft` (proposal-only — capped at `Draft`, requires human governance sign-off)
