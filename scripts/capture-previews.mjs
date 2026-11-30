/**
 * Optional local-only preview thumbnail generator for curated sites.
 * Runs locally with Playwright (no third-party screenshot APIs or URL leakage).
 * Usage: node scripts/capture-previews.mjs
 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sitesPath = resolve(rootDir, 'data/default-sites.json');
const outDir = resolve(rootDir, 'public/previews');

const sitesData = JSON.parse(readFileSync(sitesPath, 'utf-8'));

async function main() {
  let chromium;
  try {
    ({ chromium } = await import('playwright'));
  } catch {
    console.error(
      'Playwright is not installed. Install locally with: npm install -D playwright',
    );
    process.exit(1);
  }

  if (!existsSync(outDir)) {
    mkdirSync(outDir, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
  });

  let captured = 0;
  for (const site of sitesData.sites) {
    const outFile = resolve(outDir, `${site.slug}.webp`);
    if (existsSync(outFile)) continue;

    const page = await context.newPage();
    try {
      await page.goto(site.url, { waitUntil: 'domcontentloaded', timeout: 12000 });
      await page.waitForTimeout(800);
      await page.screenshot({
        path: outFile,
        type: 'webp',
        quality: 75,
        clip: { x: 0, y: 0, width: 1280, height: 800 },
      });
      captured += 1;
      console.log(`Captured ${site.slug}.webp`);
    } catch (err) {
      console.warn(`Skipped ${site.slug}: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      await page.close();
    }
  }

  await browser.close();
  console.log(`Done. Captured ${captured} new preview thumbnail(s) into public/previews/.`);
}

main();
