import { test as base, chromium, type BrowserContext, type Page } from '@playwright/test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../dist/chrome', import.meta.url));

interface Fixtures {
  /** The language of the browser. */
  readonly language: string;
  /** A browser with nothing but the extension. */
  readonly browserWithExtension: BrowserContext;
  /** The popup, opened as a page. */
  readonly popup: Page;
}

export const test = base.extend<Fixtures>({
  language: ['en-GB', { option: true }],
  browserWithExtension: async ({ language }, provide) => {
    const profile = await mkdtemp(join(tmpdir(), 'rojan-extension-'));
    const context = await chromium.launchPersistentContext(profile, {
      // The other kinds of Chromium cannot load extensions without a window.
      channel: 'chromium',
      locale: language,
      timezoneId: 'Europe/Berlin',
      args: [
        `--disable-extensions-except=${DIST}`,
        `--load-extension=${DIST}`,
        `--lang=${language}`,
      ],
      env: { ...process.env, LANGUAGE: language },
    });
    await provide(context);
    await context.close();
    await rm(profile, { recursive: true, force: true, maxRetries: 5 });
  },
  popup: async ({ browserWithExtension }, provide) => {
    const page = await browserWithExtension.newPage();
    await page.goto('chrome://extensions');
    const id = await page.locator('extensions-item').first().getAttribute('id');
    await page.setViewportSize({ width: 340, height: 600 });
    await page.goto(`chrome-extension://${id}/popup.html`);
    await provide(page);
  },
});
export { expect } from '@playwright/test';
