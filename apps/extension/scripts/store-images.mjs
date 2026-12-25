// Draws the pictures for the stores from the build for Chrome: node scripts/store-images.mjs
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const dist = fileURLToPath(new URL('../dist/chrome', import.meta.url));
const store = fileURLToPath(new URL('../store/', import.meta.url));
const icon = await readFile(new URL('../public/icons/128.png', import.meta.url), 'base64');
await mkdir(store, { recursive: true });

const TEXTS = {
  en: ['Today in three calendars', 'Convert and copy dates', 'Works offline. Reads no websites.'],
  de: ['Heute in drei Kalendern', 'Datum umrechnen und kopieren', 'Offline. Liest keine Websites.'],
  fa: ['امروز در سه تقویم', 'تبدیل و کپی تاریخ', 'بدون اینترنت، بدون دسترسی به وب‌سایت‌ها'],
};

const frame = (locale, title, text, popup) => `<!doctype html>
<html dir="${locale === 'fa' ? 'rtl' : 'ltr'}"><style>
  body { margin: 0; height: 100vh; display: flex; align-items: center; justify-content: center;
    gap: 7vw; background: linear-gradient(135deg, #ffe6b0, #ffc79a); color: #1d2530;
    font-family: 'Vazirmatn Variable', system-ui, sans-serif; }
  section { width: 34vw; } h1 { margin: 1.5vw 0 1vw; font-size: 3.6vw; line-height: 1.35; }
  p { margin: 0; font-size: 1.8vw; line-height: 1.6; } .icon { width: 7vw; }
  .popup { height: 85vh; border-radius: 14px; box-shadow: 0 20px 60px rgb(80 40 0 / 35%); }
  ${popup ? '' : 'section { width: auto; zoom: 2.2; text-align: center; }'}
</style><body><section><img class="icon" src="data:image/png;base64,${icon}">
<h1>${title}</h1><p>${text}</p></section>
${popup ? `<img class="popup" src="data:image/png;base64,${popup}">` : ''}</body></html>`;

for (const [locale, [today, converter, text]] of Object.entries(TEXTS)) {
  const profile = await mkdtemp(join(tmpdir(), 'rojan-store-'));
  const context = await chromium.launchPersistentContext(profile, {
    channel: 'chromium',
    locale,
    args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`, `--lang=${locale}`],
    deviceScaleFactor: 2,
    viewport: { width: 340, height: 600 },
  });
  const page = await context.newPage();
  await page.goto('chrome://extensions');
  const id = await page.locator('extensions-item').first().getAttribute('id');
  // The second day of Nowruz.
  await page.clock.setFixedTime('2027-03-22T12:00:00Z');
  await page.goto(`chrome-extension://${id}/popup.html`);
  const popups = [];
  for (const view of [0, 1]) {
    await page.locator('nav button').nth(view).click();
    await page.mouse.move(0, 0);
    popups.push((await page.screenshot()).toString('base64'));
  }
  const draw = async (name, width, height, html) => {
    const canvas = await context.browser().newContext({ viewport: { width, height } });
    const target = await canvas.newPage();
    await target.setContent(html);
    await target.waitForTimeout(100);
    await target.screenshot({ path: join(store, name) });
    await canvas.close();
  };
  await draw(`${locale}-1.png`, 1280, 800, frame(locale, today, text, popups[0]));
  await draw(`${locale}-2.png`, 1280, 800, frame(locale, converter, text, popups[1]));
  if (locale === 'en') await draw('tile.png', 440, 280, frame(locale, 'Rojan', today, ''));
  await context.close();
  await rm(profile, { recursive: true, force: true, maxRetries: 5 });
}
