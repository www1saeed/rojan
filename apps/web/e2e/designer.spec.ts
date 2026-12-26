import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

async function open(page: Page) {
  await page.goto('./#cards');
  await page.getByRole('textbox', { name: 'Name' }).fill('Sara');
  await page.getByRole('button', { name: 'Design it yourself' }).click();
  await expect(page.getByRole('heading', { name: 'Design a card' })).toBeVisible();
}
const stage = (page: Page) => page.getByRole('group', { name: 'The card', exact: true });
const part = (page: Page, name: string) => stage(page).getByRole('button', { name, exact: true });
async function middleOf(page: Page, name: string) {
  const box = (await part(page, name).boundingBox())!;
  const card = (await stage(page).boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  // The place on the card does not change when the page scrolls.
  return { x, y, width: box.width, left: x - card.x, top: y - card.y };
}

test('moves, turns and changes the parts of a card, and undoes it', async ({ page }) => {
  await open(page);
  const before = await middleOf(page, 'Sara');
  await page.mouse.move(before.x, before.y);
  await page.mouse.down();
  await page.mouse.move(before.x + 30, before.y + 20, { steps: 3 });
  await page.mouse.move(before.x + 60, before.y + 90, { steps: 3 });
  await page.mouse.up();
  const after = await middleOf(page, 'Sara');
  expect(after.left - before.left).toBeCloseTo(60, -1);
  expect(after.top - before.top).toBeCloseTo(90, -1);
  await expect(page.getByRole('heading', { name: 'Selected: Sara' })).toBeVisible();

  // The whole movement is one step.
  await page.getByRole('button', { name: 'Undo' }).click();
  expect((await middleOf(page, 'Sara')).top).toBeCloseTo(before.top, 0);
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
  await page.getByRole('button', { name: 'Redo' }).click();
  expect((await middleOf(page, 'Sara')).top).toBeCloseTo(after.top, 0);

  await page.getByRole('textbox', { name: 'Text' }).fill('Sara and Ali');
  await expect(part(page, 'Sara and Ali')).toBeVisible();
  await page.getByRole('button', { name: 'Festive' }).click();
  await page.getByRole('slider', { name: 'Direction' }).fill('30');
  await expect(page.getByRole('slider', { name: 'Direction' })).toHaveValue('30');
  await page.getByRole('button', { name: 'Remove' }).click();
  await expect(part(page, 'Sara and Ali')).toHaveCount(0);
  await page.keyboard.press('Control+z');
  await expect(part(page, 'Sara and Ali')).toBeVisible();

  // Another text lies over it.
  await part(page, 'Sara and Ali').press('Enter');
  const shadow = page.getByRole('checkbox');
  await shadow.check();
  await page.keyboard.press('Control+z');
  await expect(shadow).not.toBeChecked();
});

test('works with the keyboard alone', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Picture', exact: true }).click();
  await page.getByRole('button', { name: 'Nightingale' }).click();
  const bird = part(page, 'Nightingale');
  await bird.focus();
  const before = await middleOf(page, 'Nightingale');
  for (let i = 0; i < 4; i += 1) await page.keyboard.press('Shift+ArrowUp');
  await page.keyboard.press('+');
  const after = await middleOf(page, 'Nightingale');
  expect(after.top).toBeLessThan(before.top - 50);
  expect(after.width).toBeGreaterThan(before.width);
  await page.keyboard.press('.');
  await expect(page.getByRole('slider', { name: 'Direction' })).toHaveValue('5');
  await page.keyboard.press('Delete');
  await expect(bird).toHaveCount(0);
});

test('changes the background, keeps the design and saves it', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Text', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Text' })).toBeFocused();
  await page.keyboard.type('See you soon');
  await expect(part(page, 'See you soon')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole('button', { name: 'Background' }).click();
  await page.getByRole('button', { name: 'Roses', exact: true }).click();
  await page.getByRole('button', { name: 'Without picture' }).click();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  // The back button leads to the templates, and the design is still there.
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Greeting cards' })).toBeVisible();
  const corner = page
    .locator('.card-preview canvas')
    .evaluate(
      (canvas: HTMLCanvasElement) => canvas.getContext('2d')!.getImageData(5, 5, 1, 1).data[3],
    );
  expect(await corner).toBe(255);
  // The card is also there after a new start.
  await page.reload();
  const mine = page.getByRole('dialog', { name: 'My cards' });
  await openMine(page);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await mine.getByRole('button', { name: 'Sara', exact: true }).click();
  await expect(part(page, 'See you soon')).toBeVisible();

  await page.getByRole('button', { name: 'Status or story' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save picture' }).click();
  const content = await readFile(await (await download).path());
  expect([content.readUInt32BE(16), content.readUInt32BE(20)]).toEqual([1080, 1920]);
});

/** Opens the list of the own cards. */
const openMine = (page: Page) => page.getByRole('button', { name: /^My cards/ }).click();

/** A photo of 300 × 200 points, red on the left and blue on the right. */
async function photo(page: Page) {
  const url = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [300, 200];
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ff0000';
    ctx.fillRect(0, 0, 150, 200);
    ctx.fillStyle = '#0000ff';
    ctx.fillRect(150, 0, 150, 200);
    return canvas.toDataURL('image/png');
  });
  const buffer = Buffer.from(url.split(',')[1]!, 'base64');
  return { name: 'photo.png', mimeType: 'image/png', buffer };
}
/** The color at a place of the card, from 0 to 1. */
const colorAt = (page: Page, x: number, y: number) =>
  stage(page)
    .locator('canvas')
    .evaluate(
      (canvas: HTMLCanvasElement, [x, y]) => {
        const { data } = canvas
          .getContext('2d')!
          .getImageData(canvas.width * x, canvas.height * y, 1, 1);
        return data[0]! > 200 && data[2]! < 90
          ? 'red'
          : data[2]! > 200 && data[0]! < 90
            ? 'blue'
            : '';
      },
      [x, y] as const,
    );

test('puts a photo into a frame and behind the card', async ({ page }) => {
  await open(page);
  const choose = async (button: string) => {
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: button, exact: true }).click();
    return chooser;
  };
  await (await choose('Photo')).setFiles(await photo(page));
  await expect(page.getByRole('heading', { name: 'Selected: Photo' })).toBeVisible();
  await expect.poll(() => colorAt(page, 0.4, 0.5)).toBe('red');
  expect(await colorAt(page, 0.6, 0.5)).toBe('blue');
  await page.getByRole('button', { name: 'Circle' }).click();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  // Upside down, after two quarter turns
  await page.getByRole('button', { name: 'Turn the photo' }).click();
  await page.getByRole('button', { name: 'Turn the photo' }).click();
  await expect.poll(() => colorAt(page, 0.4, 0.5)).toBe('blue');
  await page.getByRole('slider', { name: 'Section, sideways' }).fill('100');
  await expect.poll(() => colorAt(page, 0.4, 0.5)).toBe('red');

  await page.getByRole('button', { name: 'As background' }).click();
  await expect(part(page, 'Photo')).toHaveCount(0);
  await page.getByRole('slider', { name: 'Veil over the photo' }).fill('0');
  await expect.poll(() => colorAt(page, 0.02, 0.98)).toBe('blue');
  await page.getByRole('button', { name: 'With picture' }).click();
  await expect.poll(() => colorAt(page, 0.02, 0.98)).toBe('');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('says when a file is not a picture that it can open', async ({ page }) => {
  await open(page);
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Photo', exact: true }).click();
  const file = { name: 'photo.heic', mimeType: 'image/heic', buffer: Buffer.from('no picture') };
  await (await chooser).setFiles(file);
  await expect(page.getByRole('alert').filter({ hasText: 'cannot be opened here' })).toBeVisible();
});

test('uses a card with a photo for somebody else, deletes it and brings it back', async ({
  page,
}) => {
  await open(page);
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Photo', exact: true }).click();
  await (await chooser).setFiles(await photo(page));
  await expect(page.getByText('Saved on this device.')).toBeVisible();
  await page.getByRole('button', { name: 'Back to the templates' }).click();

  const mine = page.getByRole('dialog', { name: 'My cards' });
  await openMine(page);
  await mine.getByRole('button', { name: 'Use for somebody else: Sara' }).click();
  // The name is selected, so it only has to be typed.
  await expect(page.getByRole('textbox', { name: 'Text' })).toBeFocused();
  await page.keyboard.type('Reza');
  await page.goBack();
  await expect(mine).toBeHidden();
  await openMine(page);
  await expect(mine.getByRole('listitem')).toHaveCount(2);

  await mine.getByRole('button', { name: 'Delete the card: Sara' }).click();
  await expect(mine.getByRole('listitem')).toHaveCount(1);
  await mine.getByRole('button', { name: 'Undo' }).click();
  await expect(mine.getByRole('listitem')).toHaveCount(2);

  // Photos come from the storage after a new start.
  await page.reload();
  await openMine(page);
  await mine.getByRole('button', { name: 'Reza', exact: true }).dblclick();
  await expect.poll(() => colorAt(page, 0.4, 0.55)).toBe('red');
  // Pressed twice, but opened once, so that one step back is enough.
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Greeting cards' })).toBeVisible();
});

test.describe('with two fingers', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test('makes a part larger', async ({ page }) => {
    await open(page);
    const { x, y, width } = await middleOf(page, 'Sara');
    const session = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', far?: number) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: far
          ? [
              { x: x - far, y, id: 1 },
              { x: x + far, y, id: 2 },
            ]
          : [],
      });
    await touch('touchStart', 15);
    for (const far of [18, 22, 26, 30]) await touch('touchMove', far);
    await touch('touchEnd');
    expect((await middleOf(page, 'Sara')).width / width).toBeGreaterThan(1.6);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });
});

test('takes the cards to another device in a file', async ({ page, browser }) => {
  await open(page);
  await page.locator('input[type=file]').first().setInputFiles('public/icon-192.png');
  await expect(page.getByText('Saved on this device.')).toBeVisible();
  await page.goto('./#cards');
  await page.reload();
  const download = page.waitForEvent('download');
  await openMine(page);
  await page.getByRole('button', { name: 'Save my cards as a file' }).click();
  const file = await (await download).path();
  const { cards, photos } = JSON.parse(await readFile(file, 'utf8')) as {
    cards: unknown[];
    photos: object;
  };
  expect(cards).toHaveLength(1);
  expect(Object.keys(photos)).toHaveLength(1);
  const load = async (on: Page, buffer: Buffer) =>
    on
      .locator('.saved-file input')
      .setInputFiles({ name: 'cards.json', mimeType: 'application/json', buffer });
  await load(page, await readFile(file));
  await expect(page.getByText('Already here: 1.')).toBeVisible();

  // A newer state from the file is the one that opens, also if the card was open before.
  await page.locator('.saved-card').click();
  await expect(part(page, 'Sara')).toBeVisible();
  await page.goBack();
  await openMine(page);
  const newer = (await readFile(file, 'utf8'))
    .replace(/"changed":\d+/, `"changed":${Date.now() + 60_000}`)
    .replace('"text":"Sara"', '"text":"Mina"');
  await load(page, Buffer.from(newer));
  await expect(page.getByText('Cards updated: 1.')).toBeVisible();
  await page.locator('.saved-card').click();
  await expect(part(page, 'Mina')).toBeVisible();

  const context = await browser.newContext();
  const other = await context.newPage();
  await other.goto('http://localhost:4173/en/#cards');
  await openMine(other);
  await load(other, Buffer.from('{}'));
  await expect(other.getByRole('alert').getByText('This is not a file with cards')).toBeVisible();
  await load(other, await readFile(file));
  await expect(other.getByText('Cards added: 1.')).toBeVisible();
  expect((await new AxeBuilder({ page: other }).analyze()).violations).toEqual([]);
  await other.locator('.saved-card').click();
  await expect(part(other, 'Sara')).toBeVisible();
  await expect(part(other, 'Photo')).toBeVisible();
  await context.close();
});

test('leads from birthdays and occasions to their cards', async ({ page }) => {
  // Yalda Night, and the birthday of somebody
  await page.clock.setFixedTime(new Date('2026-12-21T06:00:00Z'));
  await page.goto('./#birthdays');
  await page.getByRole('button', { name: 'Add a birthday' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name', { exact: true }).fill('Mina');
  await dialog.getByLabel('Year', { exact: true }).fill('1996');
  await dialog.getByLabel('Day', { exact: true }).first().fill('21');
  await dialog
    .getByRole('combobox', { name: 'Month', exact: true })
    .selectOption({ label: 'December' });
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toHaveCount(0);

  await page.goto('./#day');
  await expect(page.getByRole('button', { name: 'Make a card: Mina' })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole('button', { name: 'Make a card: Yalda Night' }).click();
  await expect(page.getByRole('combobox', { name: 'Occasion' })).toHaveValue('yalda');
  await page.goBack();
  await page.getByRole('button', { name: 'Make a card: Mina' }).click();
  const texts = page.locator('.card-line input');
  await expect(texts.nth(1)).toHaveValue('Mina');
  await expect(texts.nth(2)).toHaveValue('30 years');

  // The reminder in the morning offers it, too.
  await page.clock.setFixedTime(new Date('2026-12-21T12:00:00Z'));
  await page.goto('./#occasions');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Make a card: Yalda Night' })).toBeVisible();
  const reminders = page.getByRole('region', { name: 'Reminders' });
  await reminders.getByRole('button', { name: 'Make a card: Mina' }).click();
  await expect(texts.nth(1)).toHaveValue('Mina');
  await expect(reminders).toHaveCount(0);
});
