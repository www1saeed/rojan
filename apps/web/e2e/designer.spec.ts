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
  await page.getByRole('button', { name: 'Continue my design' }).click();
  await expect(part(page, 'See you soon')).toBeVisible();

  await page.getByRole('button', { name: 'Status or story' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save picture' }).click();
  const content = await readFile(await (await download).path());
  expect([content.readUInt32BE(16), content.readUInt32BE(20)]).toEqual([1080, 1920]);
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
