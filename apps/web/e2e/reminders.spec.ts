import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const notice = (page: Page) => page.getByRole('region', { name: 'Reminders' });

/** An event today at 14:00 in Berlin with a reminder 10 minutes before; it is 13:00. */
async function addWithReminder(page: Page, title = 'Dentist', more?: () => Promise<unknown>) {
  await page.clock.install({ time: new Date('2026-12-24T12:00:00Z') });
  await page.goto('./#day');
  await button(page, 'New event').click();
  await page.getByRole('textbox', { name: 'Title' }).fill(title);
  await page.getByRole('checkbox', { name: 'All day' }).uncheck();
  await page.getByLabel('Start time').fill('14:00');
  await page.getByLabel('End time').fill('15:00');
  await button(page, 'Add reminder').click();
  await expect(page.getByLabel('When to remind')).toHaveValue('10');
  await expect(page.getByRole('dialog')).toContainText('only while it is open');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await more?.();
  await button(page, 'Save').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}
const notifications = (page: Page) =>
  page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    return (await registration.getNotifications()).map(({ title, body }) => `${title}: ${body}`);
  });

test('reminds once, inside the app and with a notification', async ({ page, context }) => {
  await context.grantPermissions(['notifications']);
  await addWithReminder(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.clock.runFor(49 * 60_000);
  await expect(notice(page)).toHaveCount(0);
  await page.clock.runFor(61_000);
  await expect(notice(page)).toContainText('Dentist 24 December 2026, 14:00');
  await expect.poll(() => notifications(page)).toEqual(['Dentist: 24 December 2026, 14:00']);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await button(page, 'Done').click();
  await expect(notice(page)).toHaveCount(0);
  await page.reload();
  await page.clock.runFor(61_000);
  await expect(button(page, 'New event')).toBeVisible();
  await expect(notice(page)).toHaveCount(0);
});

test('shows a notification for every reminder of an event', async ({ page, context }) => {
  await context.grantPermissions(['notifications']);
  await addWithReminder(page, 'Dentist', async () => {
    await button(page, 'Add reminder').click();
    await page.getByLabel('When to remind').nth(1).selectOption('30');
  });
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.clock.runFor(31 * 60_000);
  await expect.poll(() => notifications(page)).toHaveLength(1);
  await page.clock.runFor(20 * 60_000);
  // The first one is still there and must not be replaced silently. The app plans its next check
  // only after the last one is stored, so the clock has to go on.
  await expect
    .poll(async () => {
      await page.clock.runFor(31_000);
      return notifications(page);
    })
    .toHaveLength(2);
  await expect(notice(page).getByRole('listitem')).toHaveCount(1);
});

test('shows a reminder that was missed while the app was closed', async ({ page }) => {
  await addWithReminder(page);
  await page.goto('about:blank');
  await page.clock.setSystemTime(new Date('2026-12-24T18:00:00Z'));
  await page.goto('./#month');
  await expect(notice(page)).toContainText('Dentist');
  await button(page, 'Open').click();
  await expect(page.getByRole('textbox', { name: 'Title' })).toHaveValue('Dentist');
  await expect(notice(page)).toHaveCount(0);
});
