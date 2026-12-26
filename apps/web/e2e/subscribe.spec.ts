import { expect, test } from '@playwright/test';
import { checkAccessibility } from './accessibility';

const ADDRESS = 'https://rojan.1irani.com/ics/iran-holidays-en.ics';

test('gives an address to subscribe to', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('en/calendar/1406/');
  await page.getByRole('link', { name: 'Holidays in your calendar' }).click();
  await expect(page).toHaveURL(/\/en\/subscribe\/$/);
  await expect(page.getByLabel('Address of the calendar')).toHaveValue(ADDRESS);
  await page.getByRole('button', { name: 'Copy the address' }).click();
  await expect(page.getByText('Copied.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(ADDRESS);
  await expect(
    page.getByRole('link', { name: 'Open in the calendar of this device' }),
  ).toHaveAttribute('href', ADDRESS.replace('https', 'webcal'));
});

test.describe('a view that is loaded later', () => {
  test.use({ serviceWorkers: 'block' });
  test('keeps what was entered', async ({ page, context }) => {
    // Late enough that nothing else is still going on when it arrives.
    await page.route(/PrintView.*\.js$/, async (route) => {
      await new Promise((done) => setTimeout(done, 1000));
      await route.continue();
    });
    await page.goto('./');
    await page.getByRole('link', { name: 'Holidays in your calendar' }).waitFor();
    await page.goto('./#print');
    await page.getByLabel('Sheets').selectOption({ label: 'One month' });
    // The whole app is drawn again when the connection changes.
    await context.setOffline(true);
    await expect(page.getByText('Offline', { exact: true })).toBeVisible();
    await expect(page.getByLabel('Sheets')).toHaveValue('month');
  });
});

test('serves the calendar in three languages', async ({ request }) => {
  for (const [locale, title] of [
    ['fa', 'نوروز'],
    ['de', 'Nouruz'],
    ['en', 'Nowruz'],
  ] as const) {
    const answer = await request.get(`ics/iran-holidays-${locale}.ics`);
    expect(answer.headers()['content-type']).toContain('text/calendar');
    const text = await answer.text();
    expect(text).toMatch(/^BEGIN:VCALENDAR\r\n/);
    expect(text).toContain(
      `DTSTART;VALUE=DATE:20270321\r\nDTEND;VALUE=DATE:20270322\r\nSUMMARY:${title}`,
    );
  }
});

test('saves the same holidays as a file', async ({ page }) => {
  await page.goto('de/subscribe/');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Kalenderdatei speichern' }).click();
  expect((await download).suggestedFilename()).toBe('iran-holidays-de.ics');
});

checkAccessibility(['subscribe']);
