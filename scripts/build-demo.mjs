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
  <title>domain-config-engine — MECE 4-Tab Data Model, Cases &amp; Provenance Explorer</title>
  <meta name="description" content="Bilingual ZH/EN local-first Explorer for domain-config-engine v1.2.0: GitOps PR gate, visual 4-part data model, verified industry cases, single-pass inheritance provenance, guardrails &amp; blast-radius diff, and 10-state governance.">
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
