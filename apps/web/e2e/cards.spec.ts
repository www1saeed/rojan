import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { checkAccessibility } from './accessibility';

test.beforeEach(({ page }) => page.clock.setFixedTime(new Date('2026-12-26T09:00:00Z')));

const card = (page: Page) => page.locator('.card-preview canvas');
/** A number that changes with every point of the picture. */
const drawing = (page: Page) =>
  card(page).evaluate((canvas: HTMLCanvasElement) => {
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
    let sum = 0;
    for (const value of data) sum = (sum * 31 + value) | 0;
    return sum;
  });
async function changes(page: Page, action: () => Promise<unknown>) {
  const before = await drawing(page);
  await action();
  await expect.poll(() => drawing(page)).not.toBe(before);
}

test('makes a card for a birthday and saves it as a picture', async ({ page }) => {
  await page.goto('./#birthdays');
  await page.getByRole('button', { name: 'Add a birthday' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name', { exact: true }).fill('Sara');
  await dialog.getByLabel('Year', { exact: true }).fill('1992');
  await dialog.getByLabel('Day', { exact: true }).first().fill('27');
  await dialog
    .getByRole('combobox', { name: 'Month', exact: true })
    .selectOption({ label: 'December' });
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole('button', { name: 'Make a card: Sara' }).click();

  await expect(page.getByRole('heading', { name: 'Greeting cards' })).toBeVisible();
  // The name is not in the address.
  expect(page.url()).toMatch(/#cards$/);
  await expect(card(page)).toHaveAccessibleName(/^Confetti: Happy birthday · Sara · 34 years/);
  await changes(page, () => page.getByRole('button', { name: 'Balloons' }).click());
  await changes(page, () => page.getByRole('button', { name: 'Colors 3' }).click());
  await changes(page, () => page.getByRole('button', { name: 'Handwritten' }).click());
  await changes(page, () => page.getByRole('textbox', { name: 'From' }).fill('Anna'));
  await expect(page.getByText('could not be loaded')).toBeHidden();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save picture' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('rojan-birthday.png');
  const content = await readFile(await file.path());
  expect(content.subarray(1, 4).toString()).toBe('PNG');
  expect([content.readUInt32BE(16), content.readUInt32BE(20)]).toEqual([1080, 1350]);

  // A later visit begins with a new card.
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('');
});

test('keeps own words when the occasion changes', async ({ page }) => {
  await page.goto('./#cards');
  const greeting = page.getByRole('textbox', { name: 'Greeting' });
  const message = page.getByRole('textbox', { name: 'Message' });
  await message.fill('See you at seven');
  await page.getByRole('combobox', { name: 'Occasion' }).selectOption('Nowruz');
  await expect(greeting).toHaveValue('Happy Nowruz');
  await expect(message).toHaveValue('See you at seven');
  await expect(page.getByRole('textbox', { name: 'Age or year' })).toHaveValue('1406');
  await expect(page.getByRole('button', { name: 'Spring', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('finds a template and changes picture, occasion and format', async ({ page }) => {
  await page.goto('./#cards');
  const search = page.getByRole('searchbox', { name: 'Search templates' });
  const pictures = page.locator('.card-motifs button');
  await expect(pictures).toHaveCount(12);
  await page.getByRole('button', { name: /^Show all \d+ pictures$/ }).click();
  await expect(pictures).toHaveCount(31);
  await page.getByRole('button', { name: 'Persian classics' }).click();
  await expect(pictures.filter({ hasText: 'Persian carpet' })).toBeVisible();
  await expect(pictures.filter({ hasText: 'Sunflowers' })).toHaveCount(0);

  // Another occasion keeps the kind of picture.
  await page.getByRole('combobox', { name: 'Occasion' }).selectOption('Easter');
  await expect(page.locator('.card-motifs [aria-pressed=true]')).toHaveText('Spring');

  await search.fill('Weihnachten');
  await expect(page.getByText(/^Templates found: \d+$/)).toBeVisible();
  await changes(page, () => page.getByRole('button', { name: 'Christmas tree' }).click());
  await expect(page.getByRole('textbox', { name: 'Greeting' })).toHaveValue('Merry Christmas');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await search.fill('qwertz');
  await expect(page.getByText('No template found')).toBeVisible();
  await search.fill('');
  await expect(page.getByRole('combobox', { name: 'Occasion' })).toHaveValue('christmas');

  await page.getByRole('button', { name: 'Status or story' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save picture' }).click();
  const content = await readFile(await (await download).path());
  expect([content.readUInt32BE(16), content.readUInt32BE(20)]).toEqual([1080, 1920]);
});

test('shares the picture with an app, or copies it for a service', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await context.route('https://web.whatsapp.com/**', (route) => route.fulfill({ body: 'chats' }));
  await page.addInitScript(() => {
    const shared = () => ((window as { shared?: string }).shared = 'yes');
    Object.assign(navigator, {
      canShare: () => true,
      share: ({ files }: { files: File[] }) => {
        if (files[0]?.type === 'image/png') shared();
        return Promise.resolve();
      },
    });
  });
  await page.goto('./#cards');
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Share “My card”' });
  const picture = dialog.getByRole('img', { name: 'The picture to share' });
  await expect(picture).toHaveJSProperty('naturalWidth', 1080);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await dialog.getByRole('button', { name: 'Other apps' }).click();
  await expect.poll(() => page.evaluate(() => (window as { shared?: string }).shared)).toBe('yes');

  const opened = context.waitForEvent('page');
  await dialog.getByRole('button', { name: 'WhatsApp' }).click();
  await expect(await opened).toHaveURL('https://web.whatsapp.com/');
  await page.bringToFront();
  await expect(dialog.getByText('The picture is copied')).toBeVisible();
  const types = await page.evaluate(async () => (await navigator.clipboard.read())[0]?.types);
  expect(types).toEqual(['image/png']);
});

checkAccessibility(['cards']);

test('counts the days until an event', async ({ page }) => {
  await page.goto('./#day');
  await page.getByRole('textbox', { name: 'Quick entry' }).fill('6 February 2027 Trip to Shiraz');
  await page.getByRole('button', { name: 'Check in the form' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('checkbox', { name: 'Count down the days' }).check();
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
  await page.goto('./');
  const list = page.getByRole('list', { name: 'Countdown' });
  await expect(list).toContainText('42 days left');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.reload();
  await list.getByRole('button', { name: 'Trip to Shiraz' }).click();
  await expect(dialog.getByRole('checkbox', { name: 'Count down the days' })).toBeChecked();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await list.getByRole('button', { name: 'Stop counting' }).click();
  await expect(list).toBeHidden();
});
