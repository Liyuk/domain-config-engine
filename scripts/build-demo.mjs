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
  <title>domain-config-engine — 4-Layer Provenance &amp; Blast-Radius Explorer</title>
  <meta name="description" content="Interactive local-first Explorer for domain-config-engine: 4-layer isolated schemas, multi-dimensional market inheritance provenance, shadow-transaction boundary linter, and unpaywalled 10-state governance.">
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
