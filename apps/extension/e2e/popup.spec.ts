import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './extension';

test('shows today in three calendars and the next holidays', async ({ popup }) => {
  await popup.clock.setFixedTime('2027-03-20T22:00:00+01:00');
  await popup.reload();
  await expect(popup.getByRole('heading', { level: 1 })).toHaveText('Saturday');
  await expect(popup.locator('.dates')).toContainText('29 Esfand 1405');
  await expect(popup.locator('.dates')).toContainText('20 March 2027');
  const upcoming = popup.locator('.upcoming li');
  await expect(upcoming).toHaveCount(4);
  await expect(upcoming.first()).toContainText('1 Farvardin');
  await expect(upcoming.first()).toContainText('Tomorrow');
  await expect(upcoming.nth(1)).toContainText('in 2 days');
  await expect(popup.getByRole('link', { name: 'Open calendar' })).toHaveAttribute(
    'href',
    'https://rojan.1irani.com/en/',
  );
});

test('says where the data ends', async ({ popup }) => {
  const hint = popup.getByText('The data is complete only');
  await popup.clock.setFixedTime('2027-03-22T12:00:00Z');
  await popup.reload();
  await expect(popup.locator('.upcoming li')).toHaveCount(4);
  await expect(hint).toHaveCount(0);
  // The next holidays are in 1407 already.
  await popup.clock.setFixedTime('2028-03-19T12:00:00Z');
  await popup.reload();
  await expect(hint).toBeVisible();
});

test('scrolls only its content', async ({ popup }) => {
  await popup.setViewportSize({ width: 340, height: 300 });
  await popup.addStyleTag({ content: '#root { max-height: 300px }' });
  await popup.locator('main').evaluate((main) => main.scrollTo(0, 100));
  expect(await popup.locator('main').evaluate((main) => main.scrollTop)).toBeGreaterThan(0);
  await expect(popup.getByRole('link', { name: 'Open calendar' })).toBeInViewport();
  const size = await popup.evaluate(() => {
    const { scrollWidth, scrollHeight } = document.documentElement;
    return [scrollWidth, scrollHeight];
  });
  expect(size).toEqual([340, 300]);
});

test('works without a connection and asks no server', async ({ browserWithExtension, popup }) => {
  const requests: string[] = [];
  popup.on('request', (request) => requests.push(request.url()));
  await browserWithExtension.setOffline(true);
  await popup.reload();
  await expect(popup.locator('.dates dd')).toHaveCount(3);
  expect(requests.filter((url) => !url.startsWith('chrome-extension://'))).toEqual([]);
});

for (const language of ['fa', 'de']) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test.describe(`${language} ${colorScheme}`, () => {
      test.use({ language });
      test('is accessible and fits into the popup', async ({ popup }) => {
        await popup.emulateMedia({ colorScheme });
        await expect(popup.locator('html')).toHaveAttribute('lang', language);
        await expect(popup.locator('.dates dd')).toHaveCount(3);
        for (const view of [0, 1, 2]) {
          await popup.locator('nav button').nth(view).click();
          const { violations } = await new AxeBuilder({ page: popup }).analyze();
          expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
          const overflow = await popup.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          );
          expect(overflow).toBe(0);
        }
      });
    });
  }
}

test('converts a date and copies it', async ({ browserWithExtension, popup }) => {
  await browserWithExtension.grantPermissions(['clipboard-read', 'clipboard-write']);
  await popup.getByRole('button', { name: 'Converter' }).click();
  await popup.getByLabel('Day').fill('1');
  await popup.getByLabel('Month').selectOption('Farvardin');
  await popup.getByLabel('Year').fill('۱۴۰۶');
  await expect(popup.locator('.dates')).toContainText('21 March 2027');
  await popup.getByRole('button', { name: 'Copy 21 March 2027' }).click();
  await expect(popup.getByRole('button', { name: 'Copied: 21 March 2027' })).toBeVisible();
  expect(await popup.evaluate(() => navigator.clipboard.readText())).toBe('21 March 2027');

  // The same day in another calendar.
  await popup.getByRole('combobox', { name: 'Calendar' }).selectOption('Gregorian');
  await expect(popup.getByLabel('Year')).toHaveValue('2027');
  await popup.getByLabel('Day').fill('32');
  await expect(popup.getByText('This date does not exist')).toBeVisible();
});

test('keeps the settings', async ({ popup }) => {
  await popup.clock.setFixedTime('2026-12-25T22:00:00+01:00');
  await popup.reload();
  await expect(popup.getByText('Christmas')).toHaveCount(0);
  await popup.getByRole('button', { name: 'Settings' }).click();
  await popup.getByLabel('Christian days').check();
  // In Tehran, the next day has begun.
  await popup.getByLabel('Time zone').selectOption('Tehran');
  await popup.getByLabel('Main calendar').selectOption('Gregorian');
  await popup.getByLabel('Language').selectOption('Deutsch');
  await popup.reload();
  await expect(popup.locator('html')).toHaveAttribute('lang', 'de');
  await expect(popup.locator('.dates dd').first()).toHaveText('26. Dezember 2026');
  await popup.getByRole('button', { name: 'Einstellungen' }).click();
  await popup.getByLabel('Zeitzone').selectOption('Dieses Gerät');
  await popup.getByRole('button', { name: 'Heute' }).click();
  await expect(popup.getByText('Weihnachten')).toBeVisible();
});
