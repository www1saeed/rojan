import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Without the settings of the other tests, in which the themes are off.
test.use({ storageState: { cookies: [], origins: [] } });

async function openOn(page: Page, date: string) {
  await page.clock.setFixedTime(new Date(`${date}T09:00:00Z`));
  await page.goto('./en/');
  await expect(page.getByRole('grid')).toBeVisible();
}
const hero = (page: Page) => page.locator('.theme-hero');
const ground = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const accessible = async (page: Page) =>
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

test('is orange on Halloween, and as always after it was hidden', async ({ page }) => {
  await openOn(page, '2026-10-31');
  await expect(hero(page).getByRole('heading')).toHaveText('Halloween');
  await expect(hero(page).locator('canvas')).toHaveAttribute('data-drawn', '');
  expect(await ground(page)).toBe('rgb(255, 246, 236)');
  await accessible(page);
  await hero(page).getByRole('button', { name: 'Hide for today' }).click();
  await expect(hero(page)).toHaveCount(0);
  expect(await ground(page)).toBe('rgb(251, 250, 247)');
  await page.reload();
  await expect(page.getByRole('grid')).toBeVisible();
  await expect(hero(page)).toHaveCount(0);
  await openOn(page, '2026-12-31');
  await expect(hero(page).getByRole('heading')).toHaveText('New Year’s Eve');
});

test('is black on Ashura, without anything festive', async ({ page }) => {
  await openOn(page, '2026-06-25');
  await expect(hero(page)).toHaveAttribute('data-theme', 'ashura');
  expect(await ground(page)).toBe('rgb(0, 0, 0)');
  await expect(hero(page).getByRole('button', { name: /card/i })).toHaveCount(0);
  await accessible(page);
  // Only the start page wears the colors.
  await page.getByRole('link', { name: 'Week' }).first().click();
  await expect(page).toHaveURL(/week/);
  expect(await ground(page)).toBe('rgb(251, 250, 247)');
});

test('lets the user choose what comes first', async ({ page }) => {
  // A day of mourning and Christmas on the same day, but people work on it in Iran
  await openOn(page, '2026-12-25');
  await expect(hero(page)).toHaveAttribute('data-theme', 'christmas');
  await expect(hero(page)).not.toContainText('Martyrdom');
  await page.goto('./en/#settings');
  await page.getByLabel('Also on days of mourning that are not public holidays').check();
  await page.goto('./en/');
  await expect(hero(page)).toHaveAttribute('data-theme', 'mourning');
  await expect(hero(page)).toContainText(/Also today: .*Christmas/);
  await hero(page).getByRole('link', { name: 'Choose themes' }).click();
  const panel = page.locator('.theme-panel');
  const up = panel.getByRole('button', { name: 'Move up: Christian days' });
  for (let i = 0; i < 4; i++) await up.click();
  await expect(panel.getByRole('listitem').first()).toContainText('Christian days');
  await expect(up).toHaveAttribute('aria-disabled', 'true');
  await accessible(page);
  await page.goto('./en/');
  await expect(hero(page)).toHaveAttribute('data-theme', 'christmas');
  await expect(hero(page).getByRole('button', { name: /card/i })).toBeVisible();

  await page.goto('./en/#settings');
  await panel.getByLabel('Christian days', { exact: true }).uncheck();
  await panel.getByLabel('Change the colors of the page as well').uncheck();
  await page.goto('./en/');
  await expect(hero(page)).toHaveAttribute('data-theme', 'mourning');
  await expect(hero(page)).not.toContainText('Christmas');
  expect(await ground(page)).toBe('rgb(251, 250, 247)');
});

test('shows an example in the settings only while it is chosen', async ({ page }) => {
  await openOn(page, '2026-09-10');
  await page.goto('./en/#settings');
  const choice = page.getByLabel('Look at a theme');
  for (const name of ['Halloween', 'Nowruz', 'Valentine’s Day']) {
    await choice.selectOption({ label: name });
    await expect(hero(page)).toContainText(name);
    await accessible(page);
  }
  await page.goto('./en/');
  await expect(page.getByRole('grid')).toBeVisible();
  expect(await ground(page)).toBe('rgb(251, 250, 247)');
});
