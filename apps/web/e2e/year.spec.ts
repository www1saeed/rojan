import { expect, test } from '@playwright/test';
import { checkAccessibility } from './accessibility';

test('shows a year and leads to its months', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-24T12:00:00Z'));
  await page.goto('./#year');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Year 2026');
  await expect(page.locator('.year > section')).toHaveCount(12);
  await expect(page.locator('.year td[aria-current="date"]')).toHaveText('24');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Year 2027');
  await page.getByRole('link', { name: 'March', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('March 2027');
  await expect(page.getByRole('grid')).toBeVisible();
});

test('marks holidays and own events', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-04-10T12:00:00Z'));
  await page.goto('./#month');
  await page.getByRole('button', { name: 'New event' }).first().click();
  await page.getByRole('textbox', { name: 'Title' }).fill('Picnic');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.goto('./#year');
  await expect(page.locator('.year [data-marked]')).toHaveText(['10']);
  const april = page.locator('.year > section', { has: page.getByRole('link', { name: 'April' }) });
  await expect(april.locator('[data-holiday]').first()).toContainText('Public holiday');
  await expect(page.getByRole('row', { name: /2 April/ })).toContainText('Friday');
});

test('has a page for the next Persian year', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-24T12:00:00Z'));
  await page.goto('./');
  await page.getByRole('link', { name: /Persian calendar 1406/ }).click();
  await expect(page).toHaveURL(/\/en\/calendar\/1406\/$/);
  const article = page.getByRole('article');
  await expect(article).toContainText('begins on Sunday, 21 March 2027 and has 365 days');
  await expect(page.getByRole('row', { name: /^1 Farvardin/ })).toContainText('21 March 2027');
  await page.getByRole('link', { name: 'Calendar 1405' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Persian calendar 1405');
  await page.getByRole('link', { name: 'Open this year in the calendar' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Year 2026');
});

checkAccessibility(['year', 'calendar/1406']);
