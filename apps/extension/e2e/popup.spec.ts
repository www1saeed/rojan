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
