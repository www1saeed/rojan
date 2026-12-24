// Renders apps/web/public/icon.svg to the PNG sizes required by installable web apps.
// Run from apps/web: node ../../scripts/render-icons.mjs
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const { chromium } = createRequire(resolve('package.json'))('@playwright/test');
const svg = readFileSync('public/icon.svg', 'utf8');
const browser = await chromium.launch(process.env.CI ? {} : { channel: 'msedge' });
for (const size of [192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg{display:block}</style>${svg}`);
  await page.screenshot({ path: `public/icon-${size}.png` });
}
await browser.close();
