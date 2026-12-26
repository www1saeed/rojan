import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { checkAccessibility } from './accessibility';

test.beforeEach(({ page }) => page.clock.setFixedTime(new Date('2026-12-26T12:00:00Z')));

interface Someone {
  name: string;
  date: readonly [day: string, month: string, year?: string];
  group?: string;
}

async function add(page: Page, { name, date: [day, month, year], group }: Someone) {
  await page.getByRole('button', { name: 'Add a birthday' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name', { exact: true }).fill(name);
  if (group) await dialog.getByLabel('Group').selectOption({ label: group });
  if (year) await dialog.getByLabel('Year', { exact: true }).fill(year);
  else await dialog.getByLabel('I know the year').uncheck();
  await dialog.getByLabel('Day', { exact: true }).first().fill(day);
  await dialog.getByRole('combobox', { name: 'Month', exact: true }).selectOption({ label: month });
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
}

const card = (page: Page, name: string) =>
  page.locator('.birthday-list > li').filter({ has: page.getByRole('heading', { name }) });

test('shows who is next, how old they turn and what a group adds up to', async ({ page }) => {
  await page.goto('./#birthdays');
  await expect(page.getByText('Nobody is here yet')).toBeVisible();
  await add(page, { name: 'Mina', date: ['27', 'December', '1956'], group: 'Family' });
  await add(page, { name: 'Omid', date: ['1', 'June', '1997'], group: 'Family' });
  await add(page, { name: 'Lea', date: ['26', 'December'], group: 'Friends' });

  const list = page.locator('.birthday-list h2');
  await expect(list).toHaveText(['Lea', 'Mina', 'Omid']);
  await expect(card(page, 'Lea')).toContainText('Today!');
  await expect(card(page, 'Lea')).not.toContainText('turns');
  await expect(card(page, 'Mina')).toContainText('Tomorrow');
  await expect(card(page, 'Mina')).toContainText('turns 70');

  await page.getByRole('button', { name: 'Family' }).click();
  await expect(list).toHaveText(['Mina', 'Omid']);
  const together = page.locator('.together');
  await expect(together.locator('dd').first()).toHaveText('98');
  await expect(together).toContainText(/On 1 June 2027, .Omid. has a birthday/);
  await expect(together).toContainText('100 years old together');

  // The age also appears in the month.
  await page.goto('./#month');
  await expect(page.getByRole('button', { name: /Birthday of Mina \(70\)/ })).toBeVisible();
});

test('changes a birthday, its own group and the name of the group', async ({ page }) => {
  await page.goto('./#birthdays');
  await add(page, { name: 'Sam', date: ['3', 'May', '1990'] });
  await page.getByRole('button', { name: 'Edit: Sam' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Group').selectOption({ label: 'New group …' });
  await dialog.getByLabel('Name of the new group').fill('Chess');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('button', { name: 'Chess' }).click();
  await page.getByRole('button', { name: 'Rename group' }).click();
  await page.getByRole('textbox', { name: 'Rename group' }).fill('Chess club');
  await page.getByRole('textbox', { name: 'Rename group' }).press('Enter');
  await expect(page.getByRole('button', { name: 'Chess club' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.reload();
  await expect(card(page, 'Sam')).toContainText('Chess club');

  await page.getByRole('button', { name: 'Edit: Sam' }).click();
  await dialog.getByRole('button', { name: 'Delete' }).click();
  await expect(card(page, 'Sam')).toBeHidden();
});

test('does not accept a birth in the future', async ({ page }) => {
  await page.goto('./#birthdays');
  await page.getByRole('button', { name: 'Add a birthday' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name', { exact: true }).fill('Nobody');
  await dialog.getByLabel('Day', { exact: true }).first().fill('1');
  await dialog.getByLabel('Year', { exact: true }).fill('2030');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('This day is in the future.');
});

test('leaves room for the whole header in the language with the longest names', async ({
  page,
}) => {
  await page.goto('./#birthdays');
  await page.getByRole('contentinfo').getByText('Deutsch').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  for (const width of [769, 780, 890, 900, 990, 1000, 1100, 1240, 1260]) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `${width}px`).toBe(0);
  }
});

checkAccessibility(['birthdays']);

for (const width of [1280, 360]) {
  test(`is accessible with people at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('./#birthdays');
    await add(page, { name: 'Mina', date: ['27', 'December', '1956'], group: 'Family' });
    await add(page, { name: 'Omid', date: ['1', 'June', '1997'], group: 'Family' });
    await page.getByText('More about').first().click();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.getByRole('button', { name: 'Edit: Mina' }).click();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
}

test('gives the birthdays of a group to somebody else', async ({ page, browser }) => {
  await page.goto('./#birthdays');
  await add(page, { name: 'Sara', date: ['5', 'March', '1990'], group: 'Family' });
  await expect(page.getByRole('button', { name: /^Share these/ })).toHaveCount(0);
  await add(page, { name: 'Reza', date: ['6', 'April'], group: 'Family' });
  await add(page, { name: 'Tom', date: ['7', 'May', '1980'], group: 'Friends' });
  await page.getByRole('button', { name: 'Family', exact: true }).click();
  await page.getByRole('button', { name: 'Share these 2' }).click();
  const sharing = page.getByRole('dialog', { name: 'Share “Family”' });
  await expect(sharing).toContainText('names and dates of birth, but no notes');
  const link = new URL(await sharing.getByRole('textbox', { name: 'Link' }).inputValue());
  const address = `.${link.pathname}${link.hash}`;
  await page.goto(address);
  await expect(page.locator('.shared-event')).toContainText('You have all of these already.');

  const other = await browser.newContext({ locale: 'en-GB' });
  const theirs = await other.newPage();
  await theirs.goto('./#birthdays');
  await add(theirs, { name: 'Sara', date: ['5', 'March'] });
  await theirs.goto(address);
  const shared = theirs.locator('.shared-event');
  await expect(shared.locator('.shared-tasks > li')).toHaveText([
    /Sara.*5 March 1990/,
    /Reza.*6 April$/,
  ]);
  await expect(shared).toContainText('New for you: 1.');
  expect((await new AxeBuilder({ page: theirs }).analyze()).violations).toEqual([]);
  await shared.getByLabel('Group').selectOption({ label: 'Relatives' });
  await shared.getByRole('button', { name: 'Add to my birthdays: 1' }).click();
  await expect(theirs.locator('.birthday-list > li')).toHaveCount(2);
  await expect(card(theirs, 'Reza')).toContainText('Relatives');
  await other.close();
});
