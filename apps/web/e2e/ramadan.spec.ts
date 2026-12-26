import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('counts the days until Ramadan and shows the times of a city', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-26T09:00:00Z'));
  await page.goto('./en/ramadan/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ramadan 1448');
  await expect(page.getByText('44 days until Ramadan')).toBeVisible();
  await expect(page.getByText('First day of fasting: Monday, 8 February 2027')).toBeVisible();
  await expect(page.getByText('These dates are expected.').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Fasting times for Tehran' })).toBeVisible();
  await expect(page.getByRole('row')).toHaveCount(31);
  await expect(page.getByRole('table').getByText('Qadr Night')).toHaveCount(3);

  const sahar = page.getByRole('row').nth(1).getByRole('cell').nth(1);
  const before = await sahar.innerText();
  await page.getByLabel('Stop eating before dawn').selectOption({ label: '10 minutes before' });
  await expect(sahar).not.toHaveText(before);
  await page.getByRole('searchbox').or(page.getByRole('textbox')).first().fill('Berlin');
  await page
    .getByRole('button', { name: /Berlin/ })
    .first()
    .click();
  await expect(page.getByRole('heading', { name: 'Fasting times for Berlin' })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.getByRole('button', { name: 'Share as a picture' }).click();
  const dialog = page.getByRole('dialog', { name: 'Share “Ramadan 1448”' });
  const download = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Save picture' }).click();
  expect((await download).suggestedFilename()).toBe('ramadan-1448.png');
  await dialog.getByRole('button', { name: 'Close' }).click();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.ramadan-title')).toBeVisible();
  await expect(page.locator('.ramadan-choice')).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  await page.reload();
  await expect(page.getByLabel('Stop eating before dawn')).toHaveValue('10');
});

test('counts down to the next meal during Ramadan', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-02-10T12:00:00Z') });
  await page.goto('./en/ramadan/');
  await expect(page.getByText('Blessed Ramadan!')).toBeVisible();
  await expect(page.locator('.ramadan-meal')).toContainText('until Iftar');
  await expect(page.locator('tr[aria-current=date]')).toContainText('10 February');
  await page.clock.fastForward('04:00:00');
  await expect(page.locator('.ramadan-meal')).toContainText('until the end of Sahar');
});

test('reminds before the end of Sahar while the page is open', async ({ page, context }) => {
  await context.grantPermissions(['notifications']);
  await page.addInitScript(() => {
    const shown: string[] = [];
    Object.assign(window, { shown });
    ServiceWorkerRegistration.prototype.showNotification = (title) => {
      shown.push(title);
      return Promise.resolve();
    };
  });
  // Without a place, it asks for one.
  await page.goto('en/ramadan/');
  const panel = page.locator('.ramadan-reminders');
  await expect(panel).toContainText('needs your place');
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((name) => localStorage[name].includes('themesOff'))!;
    const place = { names: { fa: 'تهران', en: 'Tehran', de: 'Teheran' } };
    const prayerPlace = { ...place, latitude: 35.694, longitude: 51.422, zone: 'Asia/Tehran' };
    localStorage[key] = JSON.stringify({ ...JSON.parse(localStorage[key]), prayerPlace });
  });
  await page.clock.install({ time: new Date('2027-02-10T00:30:00Z') });
  await page.reload();
  await panel.getByLabel('Before the end of Sahar').selectOption({ label: 'Notification' });
  await panel.getByLabel('How long before').selectOption({ label: '30 min before' });
  await expect(panel.getByRole('option', { name: 'Alarm' })).toHaveCount(0);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.clock.runFor('00:52:00');
  // Changes of the settings around that time must not swallow the reminder.
  for (let i = 0; i < 30; i += 1) {
    const label = i % 2 === 0 ? 'Notification' : 'Off';
    await panel.getByLabel('At Iftar').selectOption({ label });
    await page.clock.runFor(20_000);
  }
  await page.clock.runFor('01:00:00');
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { shown: string[] }).shown))
    .toEqual([expect.stringMatching(/^Sahar ends at 0\d:\d\d$/)]);
});
