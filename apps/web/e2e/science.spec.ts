import { expect, test } from '@playwright/test';
import { CHAPTERS } from '../src/science/chapters';
import { checkAccessibility } from './accessibility';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-24T12:00:00Z'));
});

test('explains the new year with drawings that react', async ({ page }) => {
  await page.goto('./#about');
  await page.getByRole('link', { name: 'How Rojan calculates' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How Rojan calculates');
  await page.getByRole('link', { name: 'When does the year begin?' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('When does the year begin?');
  const article = page.getByRole('article');
  await expect(article).toContainText('20 March 2027, 23:54');
  await page.getByRole('slider', { name: 'Day of the year' }).fill('1');
  await expect(page.locator('.orbit-date')).toHaveText('1 Farvardin21 March 2026');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('.orbit-date')).not.toContainText('1 Farvardin');
  await page.getByRole('button', { name: 'Pause' }).click();
  // The earth can be dragged; the first day of autumn is at the bottom.
  const earth = (await page.locator('.earth').boundingBox())!;
  const orbit = (await page.locator('.orbit > svg').boundingBox())!;
  await page.mouse.move(earth.x + earth.width / 2, earth.y + earth.height / 2);
  await page.mouse.down();
  await page.mouse.move(orbit.x + orbit.width / 2, orbit.y + orbit.height * 0.85, { steps: 4 });
  await page.mouse.up();
  await expect(page.locator('.orbit-date')).toContainText(/31 Shahrivar|1 Mehr|2 Mehr/);
  // 1403 began on the day of the equinox itself, and it is a leap year.
  await page.getByRole('slider', { name: 'Year', exact: true }).fill('1403');
  await expect(article.getByRole('status')).toContainText('before noon');
  await expect(article).toContainText('so 1403 is a leap year');
  await page.getByRole('button', { name: 'Next year' }).click();
  await expect(article.getByRole('status')).toContainText('after noon');
  await expect(article).toContainText('so 1404 is a common year');
});

test('compares leap rules, also with one of the reader', async ({ page }) => {
  await page.goto('./#science/leap-years');
  const article = page.getByRole('article');
  await page.getByRole('slider', { name: 'Year', exact: true }).fill('1583');
  await expect(article).toContainText('on 21 March in the Gregorian calendar and on 11 March');
  await page.getByRole('button', { name: '1 in 4', exact: true }).click();
  await expect(article.getByRole('status')).toContainText('365.25000 days');
  await expect(article.getByRole('status')).toContainText('130 years');
  await page.getByRole('slider', { name: 'Years in a round' }).fill('33');
  await expect(article.getByRole('status')).toContainText('more than 10000 years');
  // The next chapter begins at its top.
  await page.getByRole('link', { name: /^Next:/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
});

test('follows the moon through a month and through the seasons', async ({ page }) => {
  await page.goto('./#science/moon');
  const phase = page.locator('.moon-now .orbit-date strong');
  await expect(phase).toHaveText('Full moon');
  await page.getByRole('slider', { name: 'Days since the new moon' }).fill('0');
  await expect(phase).toHaveText('New moon');
  await expect(page.locator('.moon-now')).toContainText('9 December 2026, 04:2');
  await page.getByRole('slider', { name: 'Days since the new moon' }).fill('4');
  await expect(phase).toHaveText('Waxing crescent');
  // The first quarter is at the bottom, because the sun is on the left.
  await page.locator('.orbit > svg').scrollIntoViewIfNeeded();
  const moon = (await page.locator('.earth').boundingBox())!;
  const orbit = (await page.locator('.orbit > svg').boundingBox())!;
  await page.mouse.move(moon.x + moon.width / 2, moon.y + moon.height / 2);
  await page.mouse.down();
  await page.mouse.move(orbit.x + orbit.width / 2, orbit.y + orbit.height * 0.85, { steps: 4 });
  await page.mouse.up();
  await expect(phase).toHaveText('First quarter');
  await page.getByRole('slider', { name: 'Lunar year' }).fill('1464');
  await expect(page.getByRole('article')).toContainText(
    'Ramadan 1464: Begins on26 Mordad (17 August 2042)',
  );
});

test('shows every step of a conversion', async ({ page }) => {
  await page.goto('./#science/conversion');
  const article = page.getByRole('article');
  await expect(article.getByRole('status')).toHaveText('Day number 2461399. It is today.');
  await page.getByRole('textbox', { name: 'Day', exact: true }).fill('25');
  await expect(article.getByRole('status')).toHaveText('Day number 2461400. That is tomorrow.');
  await expect(article).toContainText('4 Dey 1405');
  await expect(article.locator('.weekdays [aria-current]')).toContainText('Friday');
  // Ten days further, which leads into the next month.
  await page.locator('.ribbon').scrollIntoViewIfNeeded();
  const ribbon = (await page.locator('.ribbon').boundingBox())!;
  await page.mouse.move(ribbon.x + ribbon.width / 2, ribbon.y + 70);
  await page.mouse.down();
  await page.mouse.move(ribbon.x + ribbon.width / 2 - 60, ribbon.y + 70, { steps: 3 });
  await page.mouse.up();
  await expect(article.getByRole('status')).toHaveText('Day number 2461410. That is in 11 days.');
  await expect(page.getByRole('textbox', { name: 'Day', exact: true })).toHaveValue('4');
});

test('shows where the sun is at a prayer time', async ({ page }) => {
  await page.goto('./#science/sun');
  const article = page.getByRole('article');
  await page.getByRole('button', { name: /^05:4\d Fajr/ }).click();
  await expect(article.locator('.readings')).toContainText(/17\.\d° below the horizon/);
  await article.getByRole('combobox', { name: 'Method' }).selectOption('muslim-world-league');
  await page.getByRole('button', { name: /Asr$/ }).click();
  await expect(article).toContainText('The shadow is 2.7 times as long as the stick.');
  // In June, the time in Berlin comes from the rule for the night and not from the sun.
  const day = page.getByRole('slider', { name: 'Day of the year' });
  await article.getByRole('combobox', { name: 'Place' }).selectOption({ label: 'Berlin' });
  await day.fill('93');
  await expect(article).toContainText('In this short night, the sun does not reach 18°');
  await day.fill('275');
  await expect(article).not.toContainText('In this short night');
  // The sun does not rise in the north of Norway in December.
  await article.getByRole('combobox', { name: 'Place' }).selectOption({ label: 'Tromsø' });
  await expect(article).toContainText('Rojan does not invent any');
  await page.getByRole('slider', { name: 'Latitude' }).fill('30');
  await expect(article).toContainText('In every night, the sun goes down 18° or more.');
});

test('is linked from the results it explains', async ({ page }) => {
  await page.goto('./#converter');
  await page.getByRole('link', { name: 'How is this calculated?' }).last().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How is a date converted?');
});

checkAccessibility(['science', ...CHAPTERS.map((id) => `science/${id}`)]);
