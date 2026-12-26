import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const share = (page: Page, text: string) =>
  page.goto(`./en/?${new URLSearchParams({ 'shared-text': text }).toString()}`);
const received = (page: Page) => page.getByRole('dialog', { name: 'Text from another app' });
const INVITATION = 'Dinner with Sara\nTomorrow at 7 pm\nhttps://example.com';

test.beforeEach(({ page }) => page.clock.setFixedTime(new Date('2026-12-26T09:00:00Z')));

test('turns a message into an event', async ({ page }) => {
  await share(page, INVITATION);
  const dialog = received(page);
  await expect(dialog).toContainText('Sunday, 27 December 2026, 19:00–20:00');
  // Neither loading again nor going back brings it back.
  expect(new URL(page.url()).search).toBe('');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await dialog.getByRole('button', { name: 'As an event' }).click();
  await expect(dialog).toHaveCount(0);
  const form = page.getByRole('dialog');
  await expect(form.getByRole('textbox', { name: 'Title' })).toHaveValue('Dinner with Sara');
  await expect(form.getByText('https://example.com')).toHaveCount(1);
  await form.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(form).toHaveCount(0);
  await page.reload();
  await expect(received(page)).toHaveCount(0);
  await page.goto('./#agenda');
  await expect(page.getByText('Dinner with Sara')).toBeVisible();
});

test('turns a message into a task, or into nothing', async ({ page }) => {
  await share(page, 'Bring the books back');
  const dialog = received(page);
  await expect(dialog).toContainText('No date was found');
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toHaveCount(0);

  await share(page, INVITATION);
  await dialog.getByRole('button', { name: 'As a task' }).click();
  const form = page.getByRole('dialog');
  await expect(form.locator('input').first()).toHaveValue('Dinner with Sara');
  await form.getByRole('button', { name: 'Save', exact: true }).click();
  await page.goto('./#tasks');
  await expect(page.getByRole('button', { name: /^Dinner with Sara Sunday, 27/ })).toBeVisible();

  await share(page, 'Training every Monday at 6 pm');
  await expect(dialog).toContainText('Weekly');
  await dialog.getByRole('button', { name: 'As a task' }).click();
  await expect(form.getByRole('combobox', { name: /repeat/i })).toHaveValue('weekly');
});

test('receives a text without a connection, whatever its end', async ({ page, context }) => {
  await page.goto('./en/');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.reload();
  await context.setOffline(true);
  // Looks like the name of a file.
  await share(page, 'See example.com');
  await expect(received(page)).toContainText('See example.com');
  const manifest = JSON.parse(
    await page
      .evaluate(() => document.querySelector('link[rel=manifest]')!.getAttribute('href')!)
      .then(async (href) => {
        await context.setOffline(false);
        return (await page.request.get(new URL(href, page.url()).href)).text();
      }),
  ) as { share_target: { action: string } };
  expect(new URL(manifest.share_target.action, page.url()).pathname).toMatch(/\/en\/$/);
});
