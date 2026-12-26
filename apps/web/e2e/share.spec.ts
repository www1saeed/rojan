import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const SITE = 'https://rojan.1irani.com/';
const local = (url: string) => url.replace(SITE, './');

async function addDinner(page: Page) {
  await page.clock.setSystemTime(new Date('2026-12-24T12:00:00Z'));
  await page.goto('./#day');
  await page.getByRole('button', { name: 'New event' }).click();
  await page.getByLabel('Title').fill('شام Dinner');
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
}
async function linkOf(page: Page, name: string): Promise<string> {
  await page.getByRole('button', { name }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Share', exact: true }).click();
  const link = await page.getByRole('textbox', { name: 'Link', exact: true }).inputValue();
  expect(link.startsWith(`${SITE}en/event/#`)).toBe(true);
  return link;
}

test('brings an event to the calendar of somebody else', async ({ page, browser }) => {
  await addDinner(page);
  const link = await linkOf(page, 'شام Dinner');
  const sharing = page.getByRole('dialog', { name: 'Share “' });
  await expect(sharing).toContainText('not stored on a server');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  const target = sharing.getByRole('link', { name: 'WhatsApp' });
  expect(decodeURIComponent((await target.getAttribute('href'))!)).toContain(link);
  // Whoever has sent it has it already.
  await page.goto(local(link));
  await expect(page.locator('.shared-event')).toContainText('already in your calendar');

  // Somebody else, whose calendar is German.
  const other = await browser.newContext({ locale: 'de-DE' });
  const theirs = await other.newPage();
  const requests: string[] = [];
  theirs.on('request', (request) => requests.push(request.url()));
  await theirs.goto(local(link));
  const shared = theirs.locator('.shared-event');
  await expect(shared).toContainText('شام Dinner');
  await expect(shared).toContainText('24 December 2026');
  const { violations } = await new AxeBuilder({ page: theirs }).analyze();
  expect(violations).toEqual([]);
  await shared.getByRole('button', { name: 'Add to my calendar' }).click();
  await expect(theirs).toHaveURL(/#day$/);
  await expect(theirs.locator('.day .events')).toContainText('شام Dinner');
  await theirs.getByRole('button', { name: 'Undo' }).click();
  await expect(theirs.locator('.day .events')).toHaveCount(0);
  // The browser keeps what is behind the "#" to itself.
  const secret = link.split('#')[1]!;
  expect(requests.some((url) => url.split('#')[0]!.includes(secret))).toBe(false);
  await other.close();
});

test('keeps the event when the language changes, and explains a broken link', async ({ page }) => {
  await addDinner(page);
  const link = await linkOf(page, 'شام Dinner');
  await page.goto(local(link).slice(0, -12));
  await page.reload();
  await expect(page.getByRole('alert').first()).toContainText('incomplete');
  await page.getByLabel('Paste the link').fill('https://example.org/');
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(page.locator('.shared-event .error')).toContainText('incomplete');
  await page.getByLabel('Paste the link').fill(`Dinner!\n${link}`);
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(page.locator('.shared-event')).toContainText('شام Dinner');
  await page
    .getByRole('contentinfo')
    .getByRole('link', { name: 'Deutsch' })
    .or(page.getByRole('contentinfo').getByRole('button', { name: 'Deutsch' }))
    .click();
  await expect(page.locator('.shared-event')).toContainText('Ein Termin für dich');
  await expect(page.locator('.shared-event')).toContainText('شام Dinner');
});

test('copies the link, and has a place to paste one', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./#settings');
  await expect(page.getByRole('link', { name: 'Open a shared link' })).toHaveAttribute(
    'href',
    /\/en\/event\/$/,
  );
  await addDinner(page);
  await page.getByRole('button', { name: 'شام Dinner' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Share', exact: true }).click();
  const sharing = page.getByRole('dialog', { name: 'Share “' });
  await sharing.getByRole('button', { name: 'Copy link' }).click();
  await expect(sharing).toContainText('The link is copied.');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('/en/event/#');
});

test('does not share an old version while there are changes', async ({ page }) => {
  await addDinner(page);
  await page.getByRole('button', { name: 'شام Dinner' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Title').fill('Lunch');
  await dialog.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(dialog).toContainText('Please save your changes first');
  await expect(page.getByRole('textbox', { name: 'Link', exact: true })).toHaveCount(0);
});

test('gives a copy of a list to somebody else', async ({ page, browser }) => {
  await page.goto('./#tasks');
  await page.getByRole('button', { name: 'New list' }).click();
  await page.getByLabel('Name of the list').fill('Picnic');
  await page.locator('.task-lists').getByRole('button', { name: 'Add' }).click();
  for (const title of ['Bread every Friday', 'Tea']) {
    await page.getByRole('combobox', { name: 'New task' }).fill(title);
    await page.locator('.task-new').getByRole('button', { name: 'Add', exact: true }).click();
    await expect(page.locator('.task-list')).toContainText([title.split(' ')[0]!]);
  }
  await page.locator('.tasks').getByRole('button', { name: 'Share', exact: true }).click();
  const link = await page.getByRole('textbox', { name: 'Link', exact: true }).inputValue();
  await page.goto(local(link));
  await expect(page.locator('.shared-event')).toContainText('You have these tasks already');

  const other = await browser.newContext({ locale: 'en-GB' });
  const theirs = await other.newPage();
  await theirs.goto(local(link));
  const shared = theirs.locator('.shared-event');
  await expect(shared.locator('.shared-tasks > li')).toHaveCount(2);
  await expect(shared).toContainText('Weekly');
  expect((await new AxeBuilder({ page: theirs }).analyze()).violations).toEqual([]);
  await shared.getByRole('button', { name: 'Add to my tasks' }).click();
  await expect(theirs.getByRole('button', { name: 'Picnic', exact: true })).toBeVisible();
  await expect(theirs.locator('.task-list > li')).toHaveCount(2);
  await other.close();
});

test('does not share a task as it was before a change', async ({ page }) => {
  await page.goto('./#tasks');
  await page.getByRole('combobox', { name: 'New task' }).fill('Tea today');
  await page.locator('.task-new').getByRole('button', { name: 'Add', exact: true }).click();
  await page.locator('.task-list').getByRole('button', { name: 'Tea' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Tomorrow' }).click();
  await dialog.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(dialog).toContainText('save your changes first');
  await expect(page.getByRole('textbox', { name: 'Link', exact: true })).toHaveCount(0);
});

test('offers the services that the user has chosen, also for a birthday', async ({ page }) => {
  await page.goto('./#settings');
  const services = page.getByRole('group', { name: 'Services in the list' });
  await expect(services.getByRole('checkbox', { name: 'WhatsApp' })).toBeChecked();
  await expect(services.getByRole('checkbox', { checked: true })).toHaveCount(3);
  await services.getByRole('checkbox', { name: 'Bale' }).check();
  await services.getByRole('checkbox', { name: 'Telegram' }).uncheck();
  await page.goto('./#birthdays');
  await page.getByRole('button', { name: 'Add a birthday' }).click();
  const form = page.getByRole('dialog');
  await form.getByLabel('Name', { exact: true }).fill('Sara');
  await form.getByLabel('Year', { exact: true }).fill('1990');
  await form.getByLabel('Day', { exact: true }).first().fill('12');
  await form.getByRole('combobox', { name: 'Month', exact: true }).selectOption({ label: 'March' });
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(form).toBeHidden();
  await page.getByRole('button', { name: 'Share: Sara' }).click();
  const sharing = page.getByRole('dialog', { name: /^Share “.*Sara/ });
  await expect(sharing.getByRole('link')).toHaveText(['WhatsApp', 'Bale', 'Email']);
  const link = await sharing.getByRole('textbox', { name: 'Link', exact: true }).inputValue();
  const href = await sharing.getByRole('link', { name: 'Bale' }).getAttribute('href');
  expect(new URL(href!).searchParams.get('url')).toBe(link);
  await page.setViewportSize({ width: 360, height: 700 });
  expect(await sharing.evaluate((box) => box.scrollWidth - box.clientWidth)).toBe(0);
  await sharing.getByRole('button', { name: 'Close' }).click();
  await expect(sharing).toHaveCount(0);
  await page.goto(local(link));
  await expect(page.locator('.shared-event')).toContainText('Sara');
});
