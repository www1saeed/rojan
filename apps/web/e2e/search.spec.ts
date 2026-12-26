import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('finds days, tasks, occasions and pages with one search', async ({ page }) => {
  await page.clock.setSystemTime(new Date('2026-12-26T12:00:00Z'));
  await page.goto('./#tasks');
  await page.getByLabel('New task').fill('Pomegranates for Yalda');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByRole('link', { name: 'Search' }).click();
  const input = page.getByLabel('Search everything');
  await expect(input).toBeFocused();
  await input.fill('yalda');
  const results = page.locator('.find');
  await expect(results.getByRole('button', { name: 'Pomegranates' })).toBeVisible();
  const occasion = results.getByRole('link', { name: /Yalda.*21 December 2027/ });
  await expect(occasion).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await occasion.click();
  await expect(page.locator('.dates')).toContainText('21 December 2027');
  // The search is still there on the way back.
  await page.goBack();
  await expect(input).toHaveValue('yalda');

  await input.fill('13 Farvardin 1406');
  await results.getByRole('link', { name: '2 April 2027' }).click();
  await expect(page.locator('.dates')).toContainText('2 April 2027');

  await page.goBack();
  await input.fill('Easter');
  await results
    .getByRole('link', { name: /Easter/ })
    .last()
    .click();
  await expect(page.locator('h1')).toBeVisible();
  await page.goBack();
  await input.fill('xyzzy');
  await expect(results.getByRole('status')).toContainText('Nothing found');
});

test('leaves no page out of reach on small phones', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#search');
  const overflow = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
  expect(await overflow()).toBe(0);
  await expect(page.locator('.nav-more').getByRole('link', { name: 'Converter' })).toBeHidden();
  await page.goto('./');
  await page.locator('.explore').getByRole('link', { name: 'Converter' }).click();
  await expect(page.locator('.converter')).toBeVisible();
  // The note about the connection needs room as well.
  await page.context().setOffline(true);
  await expect(page.locator('.offline')).toBeVisible();
  for (const width of [320, 360]) {
    await page.setViewportSize({ width, height: 640 });
    expect(await overflow(), `${width}px`).toBe(0);
  }
  await page.context().setOffline(false);
});

test('empties every search with one tap', async ({ page }) => {
  for (const [address, name] of [
    ['./#search', 'Search everything'],
    ['./en/occasions/', 'Search occasions'],
  ] as const) {
    await page.goto(address);
    const input = page.getByRole('searchbox', { name });
    const clear = page.getByRole('button', { name: 'Clear search' });
    await expect(clear).toHaveCount(0);
    await input.fill('yalda');
    await clear.click();
    await expect(input).toHaveValue('');
    await expect(input).toBeFocused();
  }
});
