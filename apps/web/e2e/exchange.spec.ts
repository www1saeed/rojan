import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const events = (page: Page) => page.locator('.events li');

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-24T12:00:00Z'));
});

async function add(page: Page, title: string, fill?: () => Promise<unknown>) {
  await page.goto('./#day');
  await button(page, 'New event').click();
  await page.getByRole('textbox', { name: 'Title' }).fill(title);
  await fill?.();
  await button(page, 'Save').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}
const choose = (page: Page, name: string, option: string) =>
  page.getByRole('combobox', { name, exact: true }).selectOption(option);

async function saved(page: Page, name: string) {
  const downloading = page.waitForEvent('download');
  await button(page, name).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe('rojan-2026-12-24.ics');
  return readFile(await download.path(), 'utf8');
}

test('exports all events or a single one', async ({ page }) => {
  await add(page, 'Plain');
  await add(page, 'Course', () => choose(page, 'Repeat', 'Weekly'));
  await add(page, 'Birthday', async () => {
    await choose(page, 'Enter dates in', 'Solar Hijri');
    await choose(page, 'Repeat', 'Yearly');
  });
  await page.goto('./#settings');
  await expect(page.getByText('Contains 3 events with their reminders')).toBeVisible();
  await expect(page.getByText('1 repeating events have no rule')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  const file = await saved(page, 'Save calendar file');
  expect(file.match(/^SUMMARY:.*$/gm)).toEqual(
    expect.arrayContaining(['SUMMARY:Plain', 'SUMMARY:Course', 'SUMMARY:Birthday']),
  );
  expect(file).toContain('RRULE:FREQ=WEEKLY');

  await page.goto('./#day');
  await events(page).getByRole('button', { name: 'Birthday' }).click();
  const birthday = await saved(page, 'Save as calendar file');
  // Today and the five years after it.
  expect(birthday.match(/^SUMMARY:.*$/gm)).toHaveLength(6);
  await expect(page.getByRole('dialog')).toContainText('Saved as single events for the next 5');
  await button(page, 'Cancel').click();

  await events(page).getByRole('button', { name: 'Plain' }).click();
  const single = await saved(page, 'Save as calendar file');
  expect(single.match(/^SUMMARY:.*$/gm)).toEqual(['SUMMARY:Plain']);
});

test('saves nothing if a series has no dates left', async ({ page }) => {
  await add(page, 'Course', async () => {
    await choose(page, 'Enter dates in', 'Solar Hijri');
    await choose(page, 'Repeat', 'Monthly');
    await choose(page, 'Ends', 'After a number of times');
    await page.getByRole('textbox', { name: 'Number of times' }).fill('1');
  });
  await page.clock.setFixedTime(new Date('2027-03-01T12:00:00Z'));
  await page.goto('./#settings');
  await page.reload();
  await expect(button(page, 'Save calendar file')).toBeDisabled();
  await expect(page.getByText('no dates from today on')).toBeVisible();
});
