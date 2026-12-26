import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const events = (page: Page) => page.locator('.events li');

async function add(page: Page, title: string) {
  await page.goto('./#day');
  await button(page, 'New event').click();
  await page.getByRole('textbox', { name: 'Title' }).fill(title);
  await button(page, 'Save').click();
  await expect(events(page).filter({ hasText: title })).toBeVisible();
}
const open = (page: Page, text: string | Buffer) =>
  page.getByLabel('Open a backup').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  });

test('saves a backup, previews it and restores it', async ({ page }) => {
  await add(page, 'One');
  await page.goto('./#settings');
  const downloading = page.waitForEvent('download');
  await button(page, 'Save backup').click();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(/^rojan-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const file = await readFile(await download.path());

  await page.goto('./#day');
  await events(page).getByRole('button').click();
  await button(page, 'Delete').click();
  await expect(events(page)).toHaveCount(0);
  await add(page, 'Two');

  await page.goto('./#settings');
  await open(page, file);
  const facts = page.locator('.restore dd');
  await expect(facts).toHaveText(['1', '0', '0']);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole('radio', { name: 'Replace all my events' }).check();
  await expect(facts).toHaveText(['1', '0', '1']);
  await button(page, 'Restore').click();
  await page.goto('./#day');
  await expect(events(page)).toHaveText(['One']);
  await button(page, 'Undo').click();
  await expect(events(page)).toHaveText(['Two']);

  await page.goto('./#settings');
  await open(page, file);
  await button(page, 'Restore').click();
  await page.goto('./#day');
  await expect(events(page)).toHaveText(['One', 'Two']);
});

test('changes nothing for a damaged file', async ({ page }) => {
  await add(page, 'One');
  await page.goto('./#settings');
  await open(page, '{"format":"rojan-backup"');
  const alert = page.getByRole('alert').filter({ hasText: 'not a backup, or it is damaged' });
  await expect(alert).toBeVisible();
  await expect(button(page, 'Restore')).toHaveCount(0);
  await page.goto('./#day');
  await expect(events(page)).toHaveText(['One']);
});

test('protects a backup with a password', async ({ page }) => {
  await add(page, 'Secret');
  await page.goto('./#settings');
  await page.getByLabel('Protect with a password').check();
  await expect(page.getByText('Nobody can recover a forgotten password')).toBeVisible();
  const first = page.getByLabel('Password', { exact: true });
  await first.fill('short');
  await button(page, 'Save backup').click();
  await expect(page.getByText('Use at least 8 characters.')).toBeVisible();
  await first.fill('red roses 1405');
  await page.getByLabel('Repeat the password').fill('red roses');
  await button(page, 'Save backup').click();
  await expect(page.getByText('The two passwords are different.')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByLabel('Repeat the password').fill('red roses 1405');
  const downloading = page.waitForEvent('download');
  await button(page, 'Save backup').click();
  const file = await readFile(await (await downloading).path());
  expect(file.toString()).not.toContain('Secret');

  await page.getByLabel('Protect with a password').uncheck();
  await open(page, file);
  await first.fill('blue roses');
  await button(page, 'Unlock').click();
  await expect(page.getByText('The password is wrong')).toBeVisible();
  await expect(button(page, 'Restore')).toHaveCount(0);
  await first.fill('red roses 1405');
  await first.press('Enter');
  await expect(button(page, 'Restore')).toBeVisible();
});

test('brings two devices together, with deletions and choices', async ({ page, browser }) => {
  const save = async (page: Page) => {
    await page.goto('./#settings');
    const downloading = page.waitForEvent('download');
    await button(page, 'Save backup').click();
    return readFile(await (await downloading).path());
  };
  const rename = async (page: Page, from: string, to: string) => {
    await page.goto('./#day');
    await events(page).filter({ hasText: from }).getByRole('button').click();
    await page.getByRole('textbox', { name: 'Title' }).fill(to);
    await button(page, 'Save').click();
    await expect(events(page).filter({ hasText: to })).toBeVisible();
  };
  const remove = async (page: Page, title: string) => {
    await page.goto('./#day');
    await events(page).filter({ hasText: title }).getByRole('button').click();
    await button(page, 'Delete').click();
    await expect(events(page).filter({ hasText: title })).toHaveCount(0);
  };
  const bring = async (page: Page, file: Buffer) => {
    await page.goto('./#settings');
    await open(page, file);
    await page.getByRole('radio', { name: 'Bring together with another device' }).check();
  };

  for (const title of ['Dentist', 'Picnic', 'Gone']) await add(page, title);
  const start = await save(page);
  const other = await (await browser.newContext()).newPage();
  await other.goto('./#settings');
  await open(other, start);
  await button(other, 'Restore').click();

  await rename(page, 'Dentist', 'Dentist at 9');
  await rename(page, 'Picnic', 'Picnic at the lake');
  await rename(other, 'Dentist', 'Dentist at 10');
  await rename(other, 'Picnic', 'Picnic in the park');
  await remove(other, 'Gone');

  await bring(page, await save(other));
  const differences = page.locator('.differences li');
  await expect(differences).toHaveCount(3);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  // The later version is chosen in advance; here, one is kept against it.
  const picnic = differences.filter({ hasText: 'Picnic' });
  await expect(picnic.getByRole('radio', { name: 'In the file' })).toBeChecked();
  await picnic.getByRole('radio', { name: 'On this device' }).check();
  await expect(page.locator('.restore dd')).toHaveText(['0', '2', '1']);
  await button(page, 'Restore').click();
  await page.goto('./#day');
  await expect(events(page)).toHaveText(['Dentist at 10', 'Picnic at the lake']);

  // The other device follows without a new decision.
  await bring(other, await save(page));
  await expect(other.locator('.differences li')).toHaveCount(1);
  await button(other, 'Restore').click();
  await other.goto('./#day');
  await expect(events(other)).toHaveText(['Dentist at 10', 'Picnic at the lake']);
  await other.context().close();
});
