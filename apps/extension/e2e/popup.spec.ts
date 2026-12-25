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
        const { violations } = await new AxeBuilder({ page: popup }).analyze();
        expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
        const overflow = await popup.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBe(0);
      });
    });
  }
}
