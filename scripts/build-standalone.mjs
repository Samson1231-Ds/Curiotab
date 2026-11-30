import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const distDir = resolve(rootDir, 'dist');
const outPath = resolve(rootDir, 'CurioTab-Standalone.html');

let html = readFileSync(resolve(distDir, 'index.html'), 'utf-8');

// Inline favicon.svg as base64 data URI
try {
  const faviconSvg = readFileSync(resolve(distDir, 'favicon.svg'));
  const faviconB64 = faviconSvg.toString('base64');
  html = html.replace(
    /href="\/?favicon\.svg"/g,
    `href="data:image/svg+xml;base64,${faviconB64}"`,
  );
} catch {
  // Ignore if missing
}

// Inline built CSS stylesheets
html = html.replace(
  /<link\s+rel="stylesheet"[^>]*href="\/?([^"]+\.css)"[^>]*>/g,
  (_match, relPath) => {
    const css = readFileSync(resolve(distDir, relPath), 'utf-8');
    return `<style>\n${css}\n</style>`;
  },
);

// Inline built JS module script (defer-safe at end of body)
html = html.replace(
  /<script\s+type="module"[^>]*src="\/?([^"]+\.js)"[^>]*><\/script>/g,
  (_match, relPath) => {
    const js = readFileSync(resolve(distDir, relPath), 'utf-8');
    // Escape closing script tags inside bundled JS safely
    const safeJs = js.replace(/<\/script>/gi, '<\\/script>');
    return `<script type="module">\n${safeJs}\n</script>`;
  },
);

writeFileSync(outPath, html, 'utf-8');
const kb = (Buffer.byteLength(html, 'utf-8') / 1024).toFixed(1);
console.log(`Built standalone single-file launch HTML: ${outPath} (${kb} KB)`);
