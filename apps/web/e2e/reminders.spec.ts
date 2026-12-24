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

type Shown = { tag: string; text: string };
declare global {
  interface Window {
    shown: Shown[];
  }
}
/**
 * Notes every notification that the browser accepted. Asking the browser for them later would depend
 * on what the operating system still displays.
 */
const recordNotifications = (page: Page) =>
  page.addInitScript(() => {
    window.shown = [];
    const show = ServiceWorkerRegistration.prototype.showNotification;
    ServiceWorkerRegistration.prototype.showNotification = async function (title, options) {
      await show.call(this, title, options);
      window.shown.push({ tag: options?.tag ?? '', text: `${title}: ${options?.body}` });
    };
  });

/**
 * Lets time pass until the notifications are there. The app plans its next check only after the last
 * one is stored, so a single jump of the clock can come too early.
 */
const expectNotifications = (page: Page, count: number) =>
  expect
    .poll(async () => {
      await page.clock.runFor(31_000);
      const shown = await page.evaluate(() => window.shown);
      // A notification with the tag of another one would replace it without a sound.
      expect(new Set(shown.map(({ tag }) => tag)).size).toBe(shown.length);
      return shown.map(({ text }) => text);
    })
    .toEqual(Array(count).fill('Dentist: 24 December 2026, 14:00'));

test('keeps an unfinished time out of the other reminders', async ({ page }) => {
  await page.goto('./#day');
  await button(page, 'New event').click();
  await button(page, 'Add reminder').click();
  await button(page, 'Add reminder').click();
  const times = page.getByRole('dialog').locator('input.time');
  const usual = await times.nth(1).inputValue();
  await times.nth(0).fill('99');
  await expect(times.nth(0)).toHaveAttribute('aria-invalid', 'true');
  await button(page, 'Remove').first().click();
  await expect(times).toHaveCount(1);
  await expect(times).toHaveValue(usual);
});

test('reminds once, inside the app and with a notification', async ({ page, context }) => {
  await context.grantPermissions(['notifications']);
  await recordNotifications(page);
  await addWithReminder(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.clock.runFor(49 * 60_000);
  await expect(notice(page)).toHaveCount(0);
  await page.clock.runFor(61_000);
  await expectNotifications(page, 1);
  await expect(notice(page)).toContainText('Dentist 24 December 2026, 14:00');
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
  await recordNotifications(page);
  await addWithReminder(page, 'Dentist', async () => {
    await button(page, 'Add reminder').click();
    await page.getByLabel('When to remind').nth(1).selectOption('30');
  });
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.clock.runFor(30 * 60_000);
  await expectNotifications(page, 1);
  await page.clock.runFor(20 * 60_000);
  await expectNotifications(page, 2);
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
