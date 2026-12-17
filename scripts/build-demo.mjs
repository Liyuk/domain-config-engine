import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DOCS_DIR = path.join(ROOT, 'docs');

mkdirSync(DOCS_DIR, { recursive: true });

const result = await build({
  entryPoints: [path.join(ROOT, 'web/src/app.ts')],
  bundle: true,
  format: 'iife',
  target: ['es2022'],
  minify: true,
  sourcemap: false,
  write: false,
  platform: 'browser',
});

const jsBundle = result.outputFiles[0]?.text ?? '';
const css = readFileSync(path.join(ROOT, 'web/src/styles.css'), 'utf8');

const html = `<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>domain-config-engine — 4-Domain Logic Coupling Governance (Trade · Marketing · Funds · Commission)</title>
  <meta name="description" content="Bilingual ZH/EN 4-Domain Coupling Workbench for domain-config-engine v2.0.0: evaluate immutable Trade, Marketing, Funds, and Commission contracts across US/UK/JP/SG/ID, trigger cross-domain leak guardrails, inspect 30-cell PR blast radius, and step through 10-state canary rollbacks.">
  <style>${css}</style>
</head>
<body>
  <div id="app"></div>
  <script>${jsBundle}</script>
</body>
</html>
`;

const indexPath = path.join(DOCS_DIR, 'index.html');
writeFileSync(indexPath, html, 'utf8');
writeFileSync(path.join(DOCS_DIR, '.nojekyll'), '', 'utf8');

console.log(
  `Built docs/index.html (${(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1)} KB, zero CDN dependencies) + docs/.nojekyll`,
);
