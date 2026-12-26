import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.beforeEach(({ page }) => page.clock.setFixedTime(new Date('2026-12-26T09:00:00Z')));

test('enters an event in one sentence', async ({ page }) => {
  await page.goto('./#agenda');
  const quick = page.getByRole('textbox', { name: 'Quick entry' });
  await quick.fill('Tomorrow 6pm dinner with Sara');
  const status = page.locator('.quick [role=status]');
  await expect(status).toContainText('dinner with Sara');
  await expect(status).toContainText('27 December 2026');
  await expect(status).toContainText('18:00–19:00');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await quick.press('Enter');
  await expect(quick).toHaveValue('');
  await expect(page.locator('.events li')).toContainText('dinner with Sara');
  await page.reload();
  await expect(page.locator('.events li')).toContainText('dinner with Sara');

  // It understands the other languages and calendars as well.
  await quick.fill('۱۲ فروردین پیک‌نیک');
  await expect(status).toContainText('12 Farvardin 1406');
});

test('opens the form with what it understood', async ({ page }) => {
  await page.goto('./#day');
  const quick = page.getByRole('textbox', { name: 'Quick entry' });
  const dialog = page.getByRole('dialog');
  await quick.fill('Buy a book');
  await expect(page.getByText('No day was found')).toBeVisible();
  await quick.press('Enter');
  await expect(dialog.getByRole('textbox', { name: 'Title' })).toHaveValue('Buy a book');
  await dialog.getByRole('button', { name: 'Cancel' }).click();

  await quick.fill('Sport every Monday at 8:30');
  await page.getByRole('button', { name: 'Check in the form' }).click();
  await expect(dialog.getByRole('textbox', { name: 'Title' })).toHaveValue('Sport');
  await expect(dialog.locator('label', { hasText: /^Repeat/ }).locator('select')).toHaveValue(
    'weekly',
  );
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
  await page.goto('./#agenda');
  await expect(page.locator('.events li').first()).toContainText('Sport');
});

test('repeats on the last Friday of a month', async ({ page }) => {
  await page.goto('./#day');
  await page.getByRole('textbox', { name: 'Quick entry' }).fill('Choir last Friday of every month');
  await page.getByRole('button', { name: 'Check in the form' }).click();
  const dialog = page.getByRole('dialog');
  const which = dialog.getByRole('combobox', { name: 'Day of the month' });
  await expect(which).toHaveValue('last');
  await expect(which.locator('option')).toHaveText([
    'Day 29',
    'The fifth Friday, if there is one',
    'The last Friday',
  ]);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
  await page.goto('./#agenda');
  await expect(page.getByRole('heading', { name: '29 January 2027' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '26 February 2027' })).toBeVisible();
});
