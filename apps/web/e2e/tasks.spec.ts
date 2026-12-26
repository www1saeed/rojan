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

test('remembers texts, offers them while typing and lets the user manage them', async ({
  page,
}) => {
  await open(page);
  const input = page.getByRole('combobox', { name: 'New task' });
  await add(page, 'Buy saffron today');
  await page.getByRole('checkbox', { name: 'Done: Buy saffron' }).click();
  await input.fill('saf');
  const offers = page.getByRole('listbox', { name: 'Texts used before' });
  await expect(offers.getByRole('option')).toHaveText(['Buy saffron']);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await input.press('ArrowDown');
  await input.press('Enter');
  await expect(input).toHaveValue('Buy saffron');
  await expect(offers).toHaveCount(0);
  // The day next to the text stays.
  await input.fill('tomorrow buy');
  await offers.getByRole('option').click();
  await expect(input).toHaveValue(/^tomorrow Buy saffron$/);

  // In a checklist, a tap adds the item. Escape closes only the list.
  await page.getByRole('button', { name: 'With checklist and reminder' }).click();
  const dialog = page.getByRole('dialog');
  const item = dialog.getByRole('combobox', { name: 'New item' });
  await item.fill('buy');
  await item.press('Escape');
  await expect(dialog).toBeVisible();
  await item.fill('buy s');
  await dialog.getByRole('listbox').getByRole('option').click();
  await expect(dialog.getByLabel('Item 1', { exact: true })).toHaveValue('Buy saffron');
  await item.fill('Rice');
  await dialog.getByRole('button', { name: 'Save' }).click();

  const saved = page.locator('.phrases');
  await saved.getByText('Saved texts (2)').click();
  await saved.getByRole('button', { name: 'Edit “Rice”' }).click();
  await saved.getByLabel('Edit “Rice”').fill('Basmati rice');
  await saved.getByRole('button', { name: 'Save', exact: true }).click();
  await saved.getByLabel('New text').fill('Call grandmother');
  await saved.getByRole('button', { name: 'Save text' }).click();
  await saved.getByRole('button', { name: 'Delete “Buy saffron”' }).click();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.reload();
  await saved.getByText('Saved texts (2)').click();
  await expect(saved.locator('li')).toHaveText(['Call grandmother', 'Basmati rice']);
});

test('brings a repeating task back on its next day', async ({ page }) => {
  await open(page);
  await add(page, 'Water the plants every day');
  const item = page.locator('.task-list > li');
  await expect(item).toHaveCount(1);
  await expect(item).toContainText('Daily');
  await expect(page.locator('[data-group="today"]')).toContainText('Water the plants');
  await page.getByRole('checkbox', { name: 'Done: Water the plants' }).click();
  await expect(page.locator('[data-group="coming"]')).toContainText('Water the plants');
  await expect(page.getByText('Done (1)')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('[data-group="today"]')).toContainText('Water the plants');
  await expect(page.getByText('Done (1)')).toHaveCount(0);
  await page.getByRole('button', { name: 'Skip this time: Water the plants' }).click();
  await expect(page.locator('[data-group="coming"]')).toContainText('Water the plants');

  // The rule can be changed, also in another calendar.
  await item.getByRole('button', { name: /^Water the plants/ }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('combobox', { name: 'Repeat', exact: true }).selectOption('Monthly');
  await dialog
    .getByRole('combobox', { name: 'Repeat by the calendar' })
    .selectOption('Solar Hijri');
  await dialog.getByLabel('Interval').fill('2');
  expect((await new AxeBuilder({ page }).include('dialog').analyze()).violations).toEqual([]);
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(item).toContainText('Monthly (Solar Hijri), interval: 2');
  await page.reload();
  await expect(item).toContainText('Monthly (Solar Hijri), interval: 2');
});

test('keeps a checklist as a template', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'With checklist and reminder' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Keep as a template' }).click();
  await expect(dialog.getByRole('status')).toContainText(['needs a title']);
  await dialog.getByRole('combobox', { name: 'What is there to do?' }).fill('Camping');
  const item = dialog.getByRole('combobox', { name: 'New item' });
  await item.fill('Tent');
  await item.press('Enter');
  await item.fill('Lamp');
  await dialog.getByRole('button', { name: 'Keep as a template' }).click();
  await expect(dialog.getByRole('status')).toContainText(['“Camping” is a template now']);
  // The message was about that title, not about the next one.
  await dialog.getByRole('combobox', { name: 'What is there to do?' }).fill('Camping 2027');
  await expect(dialog.locator('.task-steps [role=status]')).toBeEmpty();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Camping', exact: true }).click();
  await expect(dialog.getByLabel('Item 1', { exact: true })).toHaveValue('Tent');
  await expect(dialog.getByLabel('Item 2', { exact: true })).toHaveValue('Lamp');
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Delete the template “Camping”' }).click();
  await expect(page.getByRole('button', { name: 'Camping', exact: true })).toHaveCount(0);
});
