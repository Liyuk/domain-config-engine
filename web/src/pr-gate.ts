export const DCE_GITHUB_ACTION_YAML = `# Ready-to-drop GitOps PR Gate for domain-config-engine (v2.0.0)
# Copy into your repository at .github/workflows/dce-lint.yml
name: Domain Config Engine PR Gate

on:
  pull_request:
    paths:
      - 'config/domain-rules.json'
      - 'config/domain-rules/**/*.json'
      - '.github/workflows/dce-lint.yml'
  workflow_dispatch:
    inputs:
      config_file:
        description: 'Path to domain config rules JSON'
        required: false
        default: 'config/domain-rules.json'

permissions:
  contents: read

jobs:
  dce-pr-gate:
    name: Boundary Lint & Blast-Radius Diff
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js 24
        uses: actions/setup-node@v4
        with:
          node-version: '24.18.0'

      - name: Install dependencies (if package.json declares domain-config-engine)
        if: hashFiles('package-lock.json') != ''
        run: npm ci --ignore-scripts

      - name: Run dce lint, 30-cell diff & shared-core check
        env:
          INPUT_FILE: \${{ github.event.inputs.config_file }}
        run: |
          set -euo pipefail

          if [ -x "./node_modules/.bin/dce" ]; then
            DCE_CMD=(./node_modules/.bin/dce)
          else
            DCE_CMD=(npx --yes --package=domain-config-engine@^2.0.0 dce)
          fi

          TARGETS=()
          if [ -n "\${INPUT_FILE:-}" ] && [ -f "$INPUT_FILE" ]; then
            TARGETS+=("$INPUT_FILE")
          elif [ -f "config/domain-rules.json" ]; then
            TARGETS+=("config/domain-rules.json")
          fi
          if [ -d "config/domain-rules" ]; then
            while IFS= read -r -d '' f; do
              TARGETS+=("$f")
            done < <(find config/domain-rules -maxdepth 3 -name '*.json' -print0 | sort -z)
          fi
          if [ \${#TARGETS[@]} -eq 0 ] && [ -f "examples/github-action/sample-rules.json" ]; then
            TARGETS+=("examples/github-action/sample-rules.json")
          fi
          if [ \${#TARGETS[@]} -eq 0 ]; then
            echo "::error::No domain config spec found at config/domain-rules.json or config/domain-rules/**/*.json"
            exit 1
          fi

          echo "## Domain Config Engine PR Gate" >> "$GITHUB_STEP_SUMMARY"
          echo "" >> "$GITHUB_STEP_SUMMARY"

          STATUS=0
          for spec in "\${TARGETS[@]}"; do
            echo "### Checking \\\`$spec\\\`" >> "$GITHUB_STEP_SUMMARY"
            LINT_JSON="$(mktemp)"
            DIFF_JSON="$(mktemp)"
            PROMOTE_JSON="$(mktemp)"

            if ! "\${DCE_CMD[@]}" lint --file "$spec" --strict --json > "$LINT_JSON"; then
              STATUS=1
            fi
            "\${DCE_CMD[@]}" diff --patch "$spec" --json > "$DIFF_JSON"
            "\${DCE_CMD[@]}" promote --file "$spec" --json > "$PROMOTE_JSON" || true

            node -e '
              const fs = require("node:fs");
              const lint = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
              const diff = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
              const promos = JSON.parse(fs.readFileSync(process.argv[3], "utf8"));
              const spec = process.argv[4];
              const summary = [
                \`- **Boundary Linter:** \${lint.passed ? "PASSED" : "BLOCKED"} (\${lint.error_count} errors, \${lint.warning_count} warnings)\`,
                \`- **Max Explanation Cost:** \${lint.scorecard.max_explanation_cost} / 20\`,
                \`- **30-Cell Blast Radius:** \${diff.changed_cells}/\${diff.total_cells} touched (critical=\${diff.critical_cells_touched}, silent200=\${diff.silent_200_count})\`,
                \`- **Shared-Core Promotion Candidates:** \${Array.isArray(promos) ? promos.length : 0}\`,
                ""
              ];
              fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary.join("\\n"));
              for (const d of lint.diagnostics) {
                const level = d.severity === "error" ? "error" : d.severity === "warning" ? "warning" : "notice";
                console.log(\`::\${level} file=\${spec}::[\${d.code}] \${d.key}: \${d.message}\`);
              }
              if (diff.silent_200_count > 0) {
                console.error(\`::error file=\${spec}::Detected \${diff.silent_200_count} Silent 200-OK contract break(s)\`);
                process.exitCode = 1;
              }
            ' "$LINT_JSON" "$DIFF_JSON" "$PROMOTE_JSON" "$spec" || STATUS=1
          done

          exit "$STATUS"
`;

export const DCE_CLI_GATE_SNIPPET = `# 1. Enforce 4-layer isolation, Domain ACLs, Explanation Cost <= 20 & Silent 200-OK guard
npx dce lint --file config/domain-rules.json --strict

# 2. Simulate 30-cell (Market x Industry x Channel) Blast-Radius Matrix Diff before merge
npx dce diff --patch config/domain-rules.json --json

# 3. Detect >= 3 market identical regional overrides eligible for global core promotion
npx dce promote --file config/domain-rules.json

# Zero-install CI fallback (without pre-installing domain-config-engine):
npx --yes --package=domain-config-engine@^2.0.0 dce lint --file config/domain-rules.json --strict`;
