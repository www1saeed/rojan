import { expect, test, type Page } from '@playwright/test';
import { checkAccessibility } from './accessibility';

/** How many pages come out of the printer. */
async function pages(page: Page): Promise<number> {
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString('latin1');
  return pdf.match(/\/Type\s*\/Page\b/g)?.length ?? 0;
}

test('prints a year on one sheet and its months on twelve', async ({ page }) => {
  await page.goto('en/calendar/1406/');
  await page.getByRole('link', { name: 'Print' }).click();
  await expect(page).toHaveURL(/#print\/1406$/);
  const sheet = page.locator('.sheet');
  await expect(sheet).toHaveCount(1);
  await expect(sheet.getByRole('heading', { level: 3 })).toHaveText('1406');
  // The main calendar of the settings is Gregorian here, and stays on the sheet.
  await expect(page.getByLabel('Gregorian', { exact: true })).toBeChecked();
  await expect(sheet).toContainText('21 March Nowruz');
  expect(await pages(page)).toBe(1);

  await page
    .getByLabel('Sheets')
    .selectOption({ label: 'A sheet for each month, with room for notes' });
  await expect(sheet).toHaveCount(12);
  expect(await pages(page)).toBe(12);

  await page.getByLabel('Sheets').selectOption({ label: 'One month' });
  await page
    .getByRole('combobox', { name: 'Month', exact: true })
    .selectOption({ label: 'Ordibehesht' });
  await expect(sheet.getByRole('heading', { level: 3 })).toHaveText('Ordibehesht 1406');
  await page.getByLabel('Main calendar').selectOption({ label: 'Gregorian' });
  await expect(sheet.getByRole('heading', { level: 3 })).toHaveText('April 2027');
  await expect(page.getByLabel('Solar Hijri', { exact: true })).toBeChecked();
});

test('prints own events only on request', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-04-10T12:00:00Z'));
  await page.goto('./');
  await page.getByRole('button', { name: 'New event' }).first().click();
  await page.getByRole('textbox', { name: 'Title' }).fill('Secret picnic');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.goto('./#print');
  await page.getByLabel('Sheets').selectOption({ label: 'One month' });
  const sheet = page.locator('.sheet');
  await expect(sheet).toContainText('April 2027');
  await expect(sheet).not.toContainText('Secret picnic');
  await page.getByLabel('My own events').check();
  await expect(sheet).toContainText('Secret picnic');
  await expect(sheet).not.toContainText('Army Day');
});

test('gives the file for a PDF a name', async ({ page }) => {
  await page.addInitScript(() => {
    window.print = () => document.body.setAttribute('data-printed', document.title);
  });
  await page.goto('./#print/1406');
  await page.getByRole('button', { name: 'Print or save as PDF' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-printed', 'Rojan 1406');
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await expect(page).toHaveTitle('Print | Rojan');
});

test('fits onto the sheet in every language', async ({ page }) => {
  await page.goto('./#print/1406');
  const sheets = page.locator('.sheet');
  for (const language of ['فارسی', 'Deutsch', 'English']) {
    await page.getByRole('button', { name: language }).click();
    for (const year of ['1405', '1406']) {
      await page.locator('.print-choice select').nth(2).selectOption(year);
      for (const kind of ['year', 'months']) {
        await page.locator('.print-choice select').first().selectOption(kind);
        await expect(sheets).toHaveCount(kind === 'year' ? 1 : 12);
        const cut = await sheets.evaluateAll((all) =>
          all.map((sheet) => sheet.scrollHeight - sheet.clientHeight).filter((more) => more > 1),
        );
        expect(cut, `${language} ${year} ${kind}`).toEqual([]);
      }
    }
  }
});

test('does not stumble over a year that does not exist', async ({ page }) => {
  await page.goto('./#print/99999');
  await expect(page.locator('.sheet')).toHaveCount(1);
});

checkAccessibility(['print', 'print/1406']);
