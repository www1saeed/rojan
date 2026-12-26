import { expect, test } from '@playwright/test';
import { CHAPTERS as HISTORY } from '../src/history/chapters';
import { CHAPTERS as SCIENCE } from '../src/science/chapters';

const LANGUAGES = ['fa', 'de', 'en'] as const;
/** Written out here once more, because an address must never change by accident. */
const PAGES = [
  ...['calendar/1405', 'calendar/1406'],
  ...[
    'science',
    'history',
    'nowruz',
    'ramadan',
    'converter',
    'age',
    'occasions',
    'subscribe',
    'install',
    'about',
  ],
  ...SCIENCE.map((id) => `science/${id}`),
  ...HISTORY.map((id) => `history/${id}`),
];
const to = (target: string, language: string) => {
  if (target !== 'month') return `/${language}/${target}/`;
  return language === 'fa' ? '/' : `/${language}/`;
};
const NEW_VISITOR = { cookies: [], origins: [] };

test.describe('for programs that read', () => {
  // Without scripts, only what is in the files counts.
  test.use({ javaScriptEnabled: false });

  test('has a complete page for every address, in every language', async ({ page, request }) => {
    test.setTimeout(60_000);
    const titles = new Set<string>();
    for (const language of LANGUAGES) {
      for (const target of ['month', ...PAGES]) {
        const address = to(target, language);
        await page.goto(address);
        await expect(page.locator('html')).toHaveAttribute('lang', language);
        await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
        const canonical = `https://rojan.1irani.com${address}`;
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
        await expect(page.locator('link[hreflang]')).toHaveCount(4);
        titles.add(await page.title());
        const text = await page.getByRole('main').innerText();
        expect(text.length, address).toBeGreaterThan(200);
        const data = await page.locator('script[type="application/ld+json"]').textContent();
        expect(JSON.parse(data!)).toHaveProperty('@context', 'https://schema.org');
        const markdown = await (await request.get(`${address}index.md`)).text();
        expect(markdown, address).toMatch(/^# \S/m);
      }
    }
    expect(titles.size).toBe(LANGUAGES.length * (PAGES.length + 1));
  });

  test('leads to all pages from the start page', async ({ page, request }) => {
    const map = await (await request.get('sitemap.xml')).text();
    const listed = [...map.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => new URL(url!).pathname);
    expect(listed).toHaveLength(LANGUAGES.length * (PAGES.length + 1));
    const found = new Set(['/']);
    for (const address of found) {
      const response = await page.goto(address);
      expect(response?.status(), address).toBe(200);
      const links = await page
        .locator('a[href^="/"], link[hreflang]')
        .evaluateAll((all) => all.map((link) => new URL((link as HTMLLinkElement).href).pathname));
      links.forEach((link) => found.add(link));
    }
    expect([...listed].filter((address) => !found.has(address))).toEqual([]);
    const robots = await (await request.get('robots.txt')).text();
    expect(robots).toContain('Sitemap: https://rojan.1irani.com/sitemap.xml');
    expect(await (await request.get('llms.txt')).text()).toContain('/en/history/maya/index.md');
  });
});

test.describe('for new visitors', () => {
  test.use({ storageState: NEW_VISITOR });

  test('shows a page and then the calendar in the language of the address', async ({ page }) => {
    await page.goto('de/history/easter/');
    await expect(page.getByRole('button', { name: '2019' })).toBeVisible();
    await expect(page).toHaveTitle('Warum Ostern wandert · Geschichte des Kalenders | Rojan');
    await page.getByRole('link', { name: 'Woche' }).click();
    await expect(page).toHaveURL(/\/de\/#week$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    // Also on the next visit of the start page.
    await page.goto('./');
    await expect(page.getByRole('link', { name: 'Woche' })).toBeVisible();
  });
});

test('keeps old links, the back button and the chosen language', async ({ page }) => {
  await page.goto('./#history/easter');
  await expect(page).toHaveURL(/\/en\/history\/easter\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Why Easter moves');
  // Without loading the website again.
  await page.evaluate(() => Object.assign(window, { still: true }));
  await page
    .getByRole('navigation', { name: 'More' })
    .getByRole('link', { name: 'Occasions' })
    .click();
  await expect(page).toHaveURL(/\/en\/occasions\/$/);
  await page.getByRole('link', { name: 'Week' }).click();
  await expect(page).toHaveURL(/\/en\/#week$/);
  await page.goBack();
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Why Easter moves');
  expect(await page.evaluate(() => 'still' in window)).toBe(true);

  // A German link is shown in German, but the calendar stays as it is.
  await page.goto('de/about/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Über Rojan');
  await page.getByRole('link', { name: 'Woche' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  // Another language leads to the same page there.
  await page.goto('en/history/maya/');
  await page.getByRole('contentinfo').getByRole('button', { name: 'فارسی' }).click();
  await expect(page).toHaveURL(/\/fa\/history\/maya\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('تقویم مایا');
});

test('opens every address without a connection', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await context.setOffline(true);
  await page.goto('de/history/lunar/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Der islamische Mondkalender');
  await page.goto('./');
  await expect(page.getByRole('grid')).toBeVisible();
});
