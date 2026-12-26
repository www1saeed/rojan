import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('ticks off, adds, reminds and keeps the list', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-02-25T12:00:00Z'));
  await page.goto('en/nowruz/');
  const list = page.locator('.checklist');
  await expect(list.getByText('0 of 13 done')).toBeVisible();
  await list.getByRole('checkbox', { name: /Spring cleaning/ }).check();
  await list.getByLabel('Something of your own').fill('Call grandma');
  await list.getByRole('button', { name: 'Add', exact: true }).click();
  await list.getByRole('checkbox', { name: 'Call grandma' }).check();
  await list.getByRole('button', { name: 'I do not need this: Paint eggs' }).click();
  await expect(list.getByText('2 of 13 done')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await list.getByRole('button', { name: /^Remind me: Sow the sabzeh/ }).click();
  await expect(list.getByRole('button', { name: /^In your events: Sow/ })).toBeDisabled();
  await page.goto('./en/');
  await expect(page.getByRole('region', { name: 'Nowruz 1406' })).toContainText('2 of 13 done');
  await page.goto('./en/#agenda');
  await expect(page.getByText(/Sow the sabzeh/).first()).toBeVisible();

  await page.goto('en/nowruz/');
  await expect(list.getByText('2 of 13 done')).toBeVisible();
  await list.getByRole('button', { name: 'Show all suggestions again' }).click();
  await expect(list.getByText('2 of 14 done')).toBeVisible();
  await list.getByRole('button', { name: 'Remove: Call grandma' }).click();
  await expect(list.getByText('1 of 13 done')).toBeVisible();

  // The next year begins with an empty list.
  await page.clock.setFixedTime(new Date('2027-05-01T12:00:00Z'));
  await page.reload();
  await expect(list.getByText('0 of 13 done')).toBeVisible();
});
