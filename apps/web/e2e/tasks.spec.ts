import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const open = async (page: Page) => {
  await page.clock.setSystemTime(new Date('2026-12-24T12:00:00Z'));
  await page.goto('./#tasks');
};
const add = async (page: Page, text: string) => {
  await page.getByLabel('New task').fill(text);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByLabel('New task')).toHaveValue('');
};
const group = (page: Page, name: string) => page.locator(`[data-group="${name}"]`);

test('adds tasks in one line, ticks them off and shows them in the calendar', async ({ page }) => {
  await open(page);
  await page.getByLabel('New task').fill('Buy tea today');
  await expect(page.locator('.task-new .hint')).toContainText('24 December 2026');
  await add(page, 'Buy tea today');
  await add(page, 'Call the plumber');
  await expect(group(page, 'today')).toContainText('Buy tea');
  await expect(group(page, 'undated')).toContainText('Call the plumber');
  await page.getByRole('checkbox', { name: 'Done: Call the plumber' }).click();
  await expect(group(page, 'undated')).toHaveCount(0);
  await expect(page.getByText('Done (1)')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(group(page, 'undated')).toContainText('Call the plumber');

  await page.goto('./#day');
  const events = page.locator('.day .events');
  await expect(events).toContainText('Buy tea');
  await events.getByRole('checkbox', { name: 'Done: Buy tea' }).click();
  await expect(events).toHaveCount(0);
});

test('has lists and checklists that stay after a reload', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'New list' }).click();
  await page.getByLabel('Name of the list').fill('Home');
  await page.locator('.task-lists').getByRole('button', { name: 'Add' }).click();
  await expect(page.getByRole('button', { name: 'Home' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Shopping' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('Item 6', { exact: true })).toHaveValue('Tea');
  await dialog.getByLabel('New item').first().fill('Rice');
  await dialog.getByLabel('New item').first().press('Enter');
  await expect(dialog.getByLabel('Item 7', { exact: true })).toHaveValue('Rice');
  await dialog.getByRole('button', { name: 'Remove item 1' }).click();
  await dialog.getByLabel('With a day').check();
  await dialog.getByLabel('Reminder').selectOption({ label: 'On the day at 9:00' });
  const { violations } = await new AxeBuilder({ page }).include('dialog').analyze();
  expect(violations).toEqual([]);
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toHaveCount(0);

  await page.reload();
  const item = group(page, 'today').locator('.task-list > li');
  await item.getByText('0 of 6').click();
  await item.getByRole('checkbox', { name: 'Milk' }).click();
  await expect(item).toContainText('1 of 6');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  await page.getByRole('button', { name: 'Delete list' }).click();
  await expect(page.getByRole('button', { name: 'Home', exact: true })).toHaveCount(0);
  await expect(item).toContainText('Shopping');
});

test('reminds of a task and does not lose a time that cannot be read', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-24T12:00:00Z') });
  await page.goto('./#tasks');
  await page.getByLabel('New task').fill('Call Sara');
  await page.getByRole('button', { name: 'With checklist and reminder' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('With a day').check();
  await dialog.locator('input.time').fill('99');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog.getByRole('alert')).not.toBeEmpty();
  // The browser of the tests is in Berlin: it is 13:00 there.
  await dialog.locator('input.time').fill('13:30');
  await dialog.getByLabel('Reminder').selectOption({ label: '10 minutes before' });
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toHaveCount(0);
  await page.clock.runFor(19 * 60_000);
  await expect(page.locator('.notices')).not.toContainText('Call Sara: ');
  await expect
    .poll(async () => {
      await page.clock.runFor(31_000);
      return page.locator('.notices').innerText();
    })
    .toContain('Call Sara 24 December 2026, 13:30');
  // "Done" means the task here.
  await page.locator('.reminders').getByRole('button', { name: 'Done' }).click();
  await expect(page.locator('.reminders')).toHaveCount(0);
  await expect(page.getByText('Done (1)')).toBeVisible();
});
