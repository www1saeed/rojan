import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const many = (page: Page) => page.locator('.many-cards');

test('makes one picture for each name, and takes names from the birthday list', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-26T12:00:00Z'));
  await page.goto('./#birthdays');
  await page.getByRole('button', { name: 'Add a birthday' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name', { exact: true }).fill('Mina');
  await dialog.getByLabel('Group').selectOption({ label: 'Family' });
  await dialog.getByLabel('Year', { exact: true }).fill('1987');
  await dialog.getByLabel('Day', { exact: true }).first().fill('10');
  await dialog.getByRole('combobox', { name: 'Month', exact: true }).selectOption({ label: 'May' });
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('heading', { name: 'Mina' })).toBeVisible();

  await page.goto('./#cards');
  await many(page).getByText('One card for many people').click();
  await many(page).getByRole('button', { name: 'Family (1)' }).click();
  const names = many(page).getByLabel('Names, one in each line');
  await expect(names).toHaveValue('Mina');
  await names.fill('Mina\nSara\nآرش');
  await expect(many(page).getByText('Cards: 3')).toBeVisible();
  await expect(many(page).locator('li img')).toHaveCount(3);
  const pictures = await many(page)
    .locator('li img')
    .evaluateAll((all) => all.map((img) => (img as HTMLImageElement).src));
  expect(new Set(pictures).size).toBe(3);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  const files: string[] = [];
  page.on('download', (download) => files.push(download.suggestedFilename()));
  await many(page).getByRole('button', { name: 'Save all pictures' }).click();
  await expect
    .poll(() => files)
    .toEqual(['rojan-birthday-Mina.png', 'rojan-birthday-Sara.png', 'rojan-birthday-آرش.png']);
});

test('uses an own design for many', async ({ page }) => {
  await page.goto('./#cards');
  await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Sara');
  await page.getByRole('button', { name: 'Design it yourself' }).click();
  await many(page).getByText('One card for many people').click();
  await many(page).getByLabel('Names, one in each line').fill('Ali');
  await expect(many(page).locator('li img')).toHaveCount(1);
  const download = page.waitForEvent('download');
  await many(page).getByRole('button', { name: 'Save: Ali' }).click();
  expect((await download).suggestedFilename()).toBe('rojan-birthday-Ali.png');
  // The card itself stays the same.
  await expect(
    page
      .getByRole('group', { name: 'The card', exact: true })
      .getByRole('button', { name: 'Sara' }),
  ).toBeVisible();
});
