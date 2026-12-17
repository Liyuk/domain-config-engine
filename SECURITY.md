# Security Policy

## Supported Versions

| Version | Supported | Notes |
| --- | --- | --- |
| `1.2.x` | Yes | Active maintenance & governance fixes |
| `1.1.x` | Security fixes only | Upgrade to `1.2.x` recommended |
| `< 1.1.0` | No | Upgrade to `1.2.x` |

## Security & Governance Scope

`domain-config-engine` maintains **zero runtime npm dependencies** (`"dependencies": {}`) and operates locally without outbound network calls. Security-sensitive invariants include:

- **Agent Approval Boundary (`src/release/state-machine.ts`, `src/cli/mcp.ts`):** Any bypass allowing `actor.type === 'agent'` or `--mcp` tools to approve `PendingReview -> Scheduled`, bypass two-person sign-off (`domain_owner !== regional_lead`), or promote a release to `Active` (`AGENT_APPROVAL_FORBIDDEN`).
- **Domain Write ACL & Floor Bypass (`src/layers/registry.ts`, `src/resolver/engine.ts`, `src/guardrails/linter.ts`):** Any bypass allowing cross-domain writes (`author_domain !== owning_domain`), weakening of `locked_floor` compliance/fraud floors, or unauthorized additions past `restricted_intersect`.
- **Internal Node-ID Leakage (`projectToDomainConsumer`, `src/adapters/ofrep.ts`):** Unintended exposure of internal `rule-*` or raw market node IDs into downstream consumer contracts.
- **Static Browser Explorer (`docs/index.html`):** XSS or unsafe HTML injection when rendering rule values, diagnostics, or audit notes.

## Reporting a Vulnerability

**Please do not open a public GitHub Issue for security vulnerabilities.**

Instead, report privately via [GitHub Private Vulnerability Reporting](https://github.com/Liyuk/domain-config-engine/security/advisories/new) on this repository. Include:

1. Affected version (`node bin/dce.mjs --help` / `package.json` version) and file/module.
2. Minimal reproduction ruleset JSON, CLI command, or MCP JSON-RPC payload.
3. Expected invariant behavior vs. observed bypass.

We will acknowledge reports within **72 hours**, confirm reproduction and severity, and coordinate a patched release before public disclosure.
