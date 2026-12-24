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
