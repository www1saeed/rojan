import { expect, test, type Locator } from '@playwright/test';
import { checkAccessibility } from './accessibility';

test.beforeEach(({ page }) => page.clock.setFixedTime(new Date('2026-12-26T12:00:00Z')));

async function type(field: Locator, day: string, month: string, year: string) {
  await field.getByLabel('Day', { exact: true }).fill(day);
  await field.getByRole('combobox', { name: 'Month', exact: true }).selectOption({ label: month });
  await field.getByLabel('Year', { exact: true }).fill(year);
}

test('calculates an age in every calendar', async ({ page }) => {
  await page.goto('en/age/');
  const birth = page.getByRole('group', { name: 'Date of birth' });
  await type(birth, '5', 'May', '1990');
  const result = page.locator('.date-tool [aria-live]');
  await expect(result.locator('.date-result')).toHaveText('36 years, 7 months, 21 days');
  await expect(result).toContainText('Day of birth: Saturday');
  await expect(result).toContainText('Next birthday: 5 May 2027, in 130 days');
  await expect(result.locator('[data-calendar="lunar-hijri"]')).toContainText('37 years');

  // The same day in another calendar is the same age.
  await birth.getByRole('combobox', { name: 'Calendar' }).selectOption('solar-hijri');
  await expect(birth.getByLabel('Year', { exact: true })).toHaveValue('1369');
  await expect(result).toContainText('in 130 days');

  await birth.getByLabel('Year', { exact: true }).fill('1500');
  await expect(result).toContainText('The birth is after this day.');
  await birth.getByLabel('Day', { exact: true }).fill('40');
  await expect(birth.getByRole('alert')).toBeVisible();
});

test('counts the days between two dates and moves a date', async ({ page }) => {
  await page.goto('en/converter/');
  const distance = page.locator('.date-tool').filter({ hasText: 'Days between two dates' });
  await type(distance.getByRole('group', { name: 'Until' }), '21', 'March', '2027');
  await expect(distance.locator('.date-result')).toHaveText('85 days');
  await expect(distance).toContainText('12 weeks, 1 day');
  await expect(distance).toContainText('2 months, 23 days');

  const shift = page.locator('.date-tool').filter({ hasText: 'Add or subtract time' });
  await expect(shift.locator('.dates')).toContainText('5 April 2027');
  await shift.getByLabel('Direction').selectOption({ label: 'earlier' });
  await shift.getByLabel('Unit').selectOption({ label: 'Years' });
  await shift.getByLabel('Number').fill('26');
  await expect(shift.locator('.dates')).toContainText('26 December 2000');
  await shift.getByLabel('Number').fill('999999');
  await expect(shift).toContainText('beyond the years');
});

checkAccessibility(['age', 'converter']);
