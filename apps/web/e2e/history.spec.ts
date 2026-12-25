import { expect, test } from '@playwright/test';
import { CHAPTERS } from '../src/history/chapters';
import { checkAccessibility } from './accessibility';

test('leads through the stations of the calendar', async ({ page }) => {
  await page.goto('./#about');
  await page.getByRole('link', { name: 'A history of the calendar' }).click();
  await page.getByRole('link', { name: /Iranian calendars/ }).click();
  const article = page.getByRole('article');
  const earlier = article.getByRole('button', { name: 'Earlier' });
  await expect(earlier).toBeDisabled();
  for (let i = 0; i < 4; i += 1) await article.getByRole('button', { name: 'Later' }).click();
  await expect(article.locator('.time-head')).toContainText('1079');
  const picture = article.getByRole('img', { name: /Malik-Shah on his throne/ });
  await expect(picture).toBeInViewport();
  // It has been loaded.
  await expect
    .poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);
  // Fast clicks count, although the cards are still moving.
  const later = article.getByRole('button', { name: 'Later' });
  await later.evaluate(async (button: HTMLElement) => {
    for (let i = 0; i < 4; i += 1) {
      button.click();
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
  });
  await expect(article.locator('.time-head')).toContainText('31 March 1925');
  await article.getByRole('slider', { name: 'Solar hijri year' }).fill('1355');
  await expect(article.locator('.eras')).toContainText('2535');
  await expect(article.locator('.eras')).toContainText('Dragon');
});

test('is presented below the month', async ({ page }) => {
  await page.goto('./');
  const explore = page.getByRole('region', { name: 'Behind the calendar' });
  await expect(explore.getByRole('listitem')).toHaveCount(CHAPTERS.length + 5);
  await explore.getByRole('link', { name: 'The Maya calendar' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The Maya calendar');
  await page.goBack();
  await explore.getByRole('link', { name: /About Rojan/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('About Rojan');
});

test('shows the stars behind the sun', async ({ page }) => {
  await page.goto('./#history/zodiac');
  const article = page.getByRole('article');
  await article.getByRole('button', { name: 'At Nowruz' }).click();
  await expect(article.locator('.verdict')).toContainText('constellation Pisces');
  await article.getByRole('button', { name: '2100 years ago' }).click();
  await expect(article.locator('.verdict')).toContainText('100 BCE');
  await expect(article.locator('.verdict')).toContainText('constellation Aries');
  // The days are dragged to the right, because the sun wanders to the left.
  const before = await article.locator('.orbit-date').textContent();
  await article.locator('.zodiac').scrollIntoViewIfNeeded();
  const sky = (await article.locator('.zodiac').boundingBox())!;
  await page.mouse.move(sky.x + 100, sky.y + 150);
  await page.mouse.down();
  await page.mouse.move(sky.x + 240, sky.y + 150, { steps: 5 });
  await page.mouse.up();
  await expect(article.locator('.orbit-date')).not.toHaveText(before!);
});

test('shows the longer years of the lunar calendar', async ({ page }) => {
  await page.goto('./#history/lunar');
  const article = page.getByRole('article');
  const verdict = article.locator('.verdict');
  await article.getByRole('slider', { name: 'Lunar hijri year' }).fill('1');
  await expect(verdict).toContainText('16 July 622 and has 354 days');
  await article.getByRole('slider', { name: 'Lunar hijri year' }).fill('1200');
  await expect(verdict).toContainText('4 November 1785');
  await article.getByRole('slider', { name: 'Lunar hijri year' }).fill('1448');
  await expect(verdict).toContainText('17 June 2026');
  await expect(verdict).toContainText('a day apart');
  await article.getByRole('button', { name: 'Another way' }).click();
  await expect(verdict).toContainText('16 June 2026');
});

test('finds the leap month of a Chinese year', async ({ page }) => {
  await page.goto('./#history/chinese');
  const article = page.getByRole('article');
  const verdict = article.locator('.verdict').first();
  await article.getByRole('button', { name: '2025' }).click();
  await expect(verdict).toContainText('29 January 2025');
  await expect(verdict).toContainText('leap month after month 6');
  await article.getByRole('button', { name: '2026' }).click();
  await expect(verdict).toContainText('year of the Horse');
  await expect(verdict).toContainText('no leap month');
  await expect(article).toContainText('32 days before Nowruz');
});

test('compares the dates of Easter', async ({ page }) => {
  await page.goto('./#history/easter');
  const article = page.getByRole('article');
  const verdict = article.locator('.verdict');
  await article.getByRole('button', { name: '2025' }).click();
  await expect(verdict).toContainText('all celebrate together on 20 April 2025');
  await article.getByRole('button', { name: '2019' }).click();
  await expect(verdict).toContainText('21 April 2019');
  await expect(verdict).toContainText('28 April 2019, a week later');
  await expect(verdict).toContainText('it would be 24 March 2019');
});

test('turns the rings of the Maya calendar', async ({ page }) => {
  await page.goto('./#history/maya');
  const article = page.getByRole('article');
  const verdict = article.locator('.verdict');
  await article.getByRole('button', { name: '21 December 2012' }).click();
  await expect(verdict).toContainText('13.0.0.0.0');
  await expect(verdict).toContainText("4 Ajaw 3 K'ank'in");
  await article.getByRole('button', { name: '1 on', exact: true }).click();
  await expect(verdict).toContainText('13.0.0.0.1');
  await article.getByRole('button', { name: 'Start of the count' }).click();
  await expect(verdict).toContainText('11 August 3114 BCE');
  await expect(article.getByRole('button', { name: '1 back', exact: true })).toBeDisabled();
});

test.describe('without a connection', () => {
  test.use({ serviceWorkers: 'block' });

  test('says what a missing picture shows', async ({ page }) => {
    await page.route(/\.webp$/, (route) => route.abort());
    await page.goto('./#history/timeline');
    await expect(page.getByText('Relief with figures on a staircase in Persepolis')).toBeVisible();
  });
});

checkAccessibility(['history', ...CHAPTERS.map((id) => `history/${id}`)]);
