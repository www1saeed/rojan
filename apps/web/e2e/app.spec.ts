import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { CHAPTERS } from '../src/science/chapters';

const NOW = new Date('2026-12-24T12:00:00Z');

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
});

const setting = (page: Page, name: string) =>
  page
    .getByRole('combobox', { name, exact: true })
    .or(page.getByRole('textbox', { name, exact: true }))
    .or(page.getByRole('checkbox', { name, exact: true }));

test('shows today in all three calendars and labels the official lunar date', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('December 2026');
  const details = page.getByRole('region', { name: 'Selected day' });
  await expect(details).toContainText('24 December 2026');
  await expect(details).toContainText('3 Dey 1405');
  await expect(details).toContainText('14 Rajab 1448');
  await expect(details).toContainText('Official');
});

test.describe('first visit', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test('starts in Persian with the solar calendar and Persian digits everywhere', async ({
    page,
  }) => {
    await page.goto('./');
    await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('دی ۱۴۰۵');
    await expect(page).toHaveTitle('روژان');
    await page.getByRole('button', { name: 'رویداد تازه' }).click();
    await page.getByRole('checkbox', { name: 'تمام روز' }).uncheck();
    const start = page.getByRole('textbox', { name: 'ساعت شروع' });
    await start.fill('0930');
    await start.blur();
    await expect(start).toHaveValue('۰۹:۳۰');
    await page.getByRole('button', { name: 'انصراف' }).click();
    // Gregorian dates have Latin digits, to tell them apart.
    await expect(page.locator('.period-spans')).toContainText('دسامبر 2026 – ژانویه 2027');
    await expect(page.locator('.month [aria-selected=true] .day-secondary')).toHaveText('24۱۴');
    await expect(page.locator('.dates')).toContainText('24 دسامبر 2026');
    for (const view of [
      'month',
      'week',
      'day',
      'agenda',
      'occasions',
      'converter',
      'settings',
      'about',
    ]) {
      await page.goto(`./#${view}`);
      const text = await page.evaluate(() => {
        // Names of sources keep their own spelling.
        const others = document.querySelectorAll('.sources, [data-calendar=gregorian]');
        for (const element of others) element.remove();
        return document.body.innerText;
      });
      // The choice of Latin digits shows them as an example.
      const latin = text.replace('لاتین (123)', '').match(/.*[0-9].*/g) ?? [];
      expect(latin, view).toEqual([]);
      await page.reload();
    }
  });
});

test('names icon buttons in a tooltip and credits the author in the footer', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Next', exact: true }).hover();
  await expect(page.locator('.tooltip')).toHaveText('Next');
  await page.mouse.move(0, 0);
  await expect(page.locator('.tooltip')).toBeHidden();
  const footer = page.getByRole('contentinfo');
  await expect(footer.getByRole('link', { name: 'Saeed Hatami' })).toHaveAttribute(
    'href',
    'https://1saeed.com',
  );
  await expect(footer.getByRole('link')).toHaveCount(2);
  await expect(footer).not.toContainText('1saeed.com');
  await footer.getByRole('button', { name: 'فارسی' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('دی ۱۴۰۵');
});

test('navigates by buttons, lists and keyboard', async ({ page }) => {
  await page.goto('./');
  const heading = page.getByRole('heading', { level: 1 });
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(heading).toHaveText('January 2027');
  await page.getByRole('button', { name: 'Today' }).click();
  await page.getByRole('button', { name: /^Thursday, 24 December 2026/ }).focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await expect(heading).toHaveText('January 2027');
  await expect(page.getByRole('button', { name: /^Friday, 1 January 2027/ })).toBeFocused();
  await setting(page, 'Year').selectOption('2030');
  await setting(page, 'Month').selectOption('February');
  await expect(heading).toHaveText('February 2030');
  await expect(page.getByRole('region', { name: 'Selected day' })).toContainText(
    'The data is complete only for',
  );
});

test('stays usable at both ends of the supported range in every calendar', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const calendar of ['solar-hijri', 'gregorian', 'lunar-hijri']) {
    await page.goto('./#settings');
    await setting(page, 'Main calendar').selectOption(calendar);
    for (const edge of ['first', 'last'] as const) {
      await page.goto('./#month');
      const years = setting(page, 'Year').locator('option');
      const year = await years.nth(edge === 'first' ? 0 : -1).getAttribute('value');
      await setting(page, 'Year').selectOption(year);
      await setting(page, 'Month').selectOption(edge === 'first' ? '1' : '12');
      await page.getByRole('button', { name: edge === 'first' ? 'Previous' : 'Next' }).click();
      for (const view of ['week', 'day', 'occasions', 'converter', 'month']) {
        await page.goto(`./#${view}`);
        await expect(page.getByRole('heading').first()).toBeVisible();
      }
    }
  }
  expect(errors).toEqual([]);
});

test('switches language, direction, calendar and digits independently, and remembers them', async ({
  page,
}) => {
  await page.goto('./#settings');
  // A language brings its usual calendar and digits, which can then be changed.
  await setting(page, 'Language').selectOption('de');
  await setting(page, 'Hauptkalender').selectOption('solar-hijri');
  await setting(page, 'Ziffern').selectOption('persian');
  await page.goto('./#month');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dey ۱۴۰۵');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dey ۱۴۰۵');
  await page.goto('./#settings');
  await setting(page, 'Sprache').selectOption('fa');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.goto('./#month');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('دی ۱۴۰۵');
  await page.getByRole('button', { name: /^پنجشنبه، ۳ دی ۱۴۰۵/ }).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('button', { name: /^جمعه، ۴ دی ۱۴۰۵/ })).toBeFocused();
});

test('says who made it, what it does with data and where contents come from', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Sources and privacy' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('About Rojan');
  await expect(page.getByRole('main').getByRole('link', { name: 'Saeed Hatami' })).toBeVisible();
  await expect(page.getByText('hosted by GitHub Pages')).toBeVisible();
  await expect(page.getByRole('link', { name: 'GeoNames' })).toBeVisible();
  await page.getByText('Software libraries').click();
  await expect(page.getByLabel('Software libraries')).toContainText('adhan');
  await expect(page.getByLabel('Software libraries')).toContainText('MIT');
});

test('leads back to the top of a long page', async ({ page }) => {
  await page.goto('./#occasions');
  const button = page.getByRole('button', { name: 'Back to top' });
  await expect(page.getByText('Ashura', { exact: true })).toBeVisible();
  await expect(button).toBeHidden();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(button).toBeVisible();
  await expect(button.locator('circle').last()).toHaveAttribute('stroke-dasharray', '100 100');
  // It does not cover the languages at the end of the page.
  await page.getByRole('button', { name: 'Deutsch' }).click({ trial: true });
  await button.click();
  await expect(button).toBeHidden();
  expect(await page.evaluate(() => window.scrollY)).toBeLessThan(600);
  // The focus moved to the start of the page as well.
  await expect(page.locator('.brand')).toBeFocused();
});

test('converts dates and rejects days that do not exist', async ({ page }) => {
  await page.goto('./#converter');
  await setting(page, 'Calendar').selectOption('solar-hijri');
  await setting(page, 'Day').fill('۳۰');
  await setting(page, 'Month').selectOption('Esfand');
  await setting(page, 'Year').fill('1403');
  await expect(page.getByText('20 March 2025')).toBeVisible();
  // No official calendar covers that year.
  await expect(page.getByText('Calculated', { exact: true })).toBeVisible();
  await setting(page, 'Year').fill('1404');
  await expect(page.getByText('This date does not exist in the selected calendar.')).toBeVisible();
  await setting(page, 'Year').fill('900');
  await setting(page, 'Day').fill('1');
  await expect(page.getByText('This date is outside the supported range.')).toBeVisible();
});

test('shows holidays with a fixed solar date in other years', async ({ page }) => {
  await page.goto('./#occasions');
  await page.getByLabel('Year', { exact: true }).selectOption('2030');
  const republic = page.getByRole('listitem').filter({ hasText: 'Islamic Republic Day' });
  await expect(republic).toContainText('1 April');
  await expect(republic).toContainText('Expected');
  await expect(page.getByText('Laws can still change')).toBeVisible();
  // It follows the moon, so its day is not known yet.
  await expect(page.getByText('Ashura', { exact: true })).toBeHidden();
  // The day became a holiday after the referendum.
  await page.getByLabel('Year', { exact: true }).selectOption('1975');
  await expect(page.getByText('Nature Day', { exact: false })).toBeVisible();
  await expect(republic).toBeHidden();
});

test('lists the occasions of a year and shows or hides groups on request', async ({ page }) => {
  await page.goto('./#occasions');
  await expect(page.getByText('Ashura', { exact: true })).toBeVisible();
  // 2026 begins before the data does, so both notes apply.
  await expect(page.getByText('Not every occasion shown is officially confirmed')).toBeVisible();
  await expect(page.getByText('The data is complete only for 1405–1406')).toBeVisible();
  await page.goto('./#settings');
  await setting(page, 'Public holidays').uncheck();
  await page.goto('./#occasions');
  await expect(page.getByText('Ashura', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Nowruz', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Saadi Day')).toBeVisible();
  await expect(page.getByText('World Water Day')).toHaveCount(0);
  await page.goto('./#settings');
  await setting(page, 'International days').check();
  await page.goto('./#occasions');
  await expect(page.getByText('World Water Day')).toBeVisible();

  // Every group can be switched on and off, and the choice survives a reload.
  for (const [group, title] of [
    ['Christian days', 'Good Friday'],
    ['Professions and industries', 'Pilots Day'],
  ] as const) {
    await expect(page.getByText(title, { exact: true })).toHaveCount(0);
    await page.goto('./#settings');
    await setting(page, group).check();
    await page.goto('./#occasions');
    await page.reload();
    await expect(page.getByText(title, { exact: true })).toBeVisible();
    await page.goto('./#settings');
    await setting(page, group).uncheck();
    await page.goto('./#occasions');
    await expect(page.getByText(title, { exact: true })).toHaveCount(0);
  }
});

test('searches the occasions of the year in any language', async ({ page }) => {
  await page.goto('./#occasions');
  const search = page.getByRole('searchbox', { name: 'Search occasions' });
  await search.fill('یلدا');
  await expect(page.getByText('Yalda Night')).toBeVisible();
  await expect(page.getByText('Found: 1')).toBeVisible();
  await expect(page.locator('.occasion-month')).toHaveCount(1);
  await search.fill('World Water');
  await expect(page.locator('main').getByRole('status')).toContainText(
    'Hidden groups are not searched',
  );
  await search.clear();
  await expect(page.getByText('Saadi Day')).toBeVisible();
});

test('shows the kind of an occasion and its date in the calendar it follows', async ({ page }) => {
  await page.goto('./#occasions');
  const chips = async (title: string) => {
    await page.getByRole('searchbox', { name: 'Search occasions' }).fill(title);
    return page.locator('.occasion-month li').first().locator('.chip');
  };
  const lunar = await chips('Ashura');
  await expect(lunar).toHaveText(['Religious', /^10 Muharram\*?$/]);
  await expect(lunar.last()).toHaveAttribute('data-calendar', 'lunar-hijri');
  await expect(await chips('Yalda')).toHaveText(['Ancient', /^\d+ (Azar|Dey)$/]);
});

test('lists the occasions of a day without labels', async ({ page }) => {
  await page.goto('./#day');
  const details = page.getByRole('region', { name: 'Selected day' });
  await expect(details.locator('.occasions li').first()).toBeVisible();
  await expect(details.locator('.occasions li').first()).toContainText(
    /^(National|Religious|Ancient|International|Christian|Profession): ./,
  );
  await expect(details.locator('.chip')).toHaveCount(0);
});

test('explains the new year with drawings that react', async ({ page }) => {
  await page.goto('./#about');
  await page.getByRole('link', { name: 'How Rojan calculates' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How Rojan calculates');
  await page.getByRole('link', { name: 'When does the year begin?' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('When does the year begin?');
  const article = page.getByRole('article');
  await expect(article).toContainText('20 March 2027, 23:55');
  await page.getByRole('slider', { name: 'Day of the year' }).fill('1');
  await expect(page.locator('.orbit-date')).toHaveText('1 Farvardin21 March 2026');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('.orbit-date')).not.toContainText('1 Farvardin');
  await page.getByRole('button', { name: 'Pause' }).click();
  // The earth can be dragged; the first day of autumn is at the bottom.
  const earth = (await page.locator('.earth').boundingBox())!;
  const orbit = (await page.locator('.orbit > svg').boundingBox())!;
  await page.mouse.move(earth.x + earth.width / 2, earth.y + earth.height / 2);
  await page.mouse.down();
  await page.mouse.move(orbit.x + orbit.width / 2, orbit.y + orbit.height * 0.85, { steps: 4 });
  await page.mouse.up();
  await expect(page.locator('.orbit-date')).toContainText(/31 Shahrivar|1 Mehr|2 Mehr/);
  // 1403 began on the day of the equinox itself, and it is a leap year.
  await page.getByRole('slider', { name: 'Year', exact: true }).fill('1403');
  await expect(article.getByRole('status')).toContainText('before noon');
  await expect(article).toContainText('so 1403 is a leap year');
  await page.getByRole('button', { name: 'Next year' }).click();
  await expect(article.getByRole('status')).toContainText('after noon');
  await expect(article).toContainText('so 1404 is a common year');
});

test('filters the occasions of the year by group and confirmation', async ({ page }) => {
  await page.goto('./#occasions');
  const filter = page.getByRole('group', { name: 'Filter occasions' });
  const button = (name: string) => filter.getByRole('button', { name });
  const title = (name: string) => page.getByText(name, { exact: true });

  // A group that the settings hide can still be chosen here.
  await expect(title('Pilots Day')).toHaveCount(0);
  await button('Professions and industries').click();
  await expect(button('Professions and industries')).toHaveAttribute('aria-pressed', 'true');
  await expect(title('Pilots Day')).toBeVisible();
  await expect(title('Saadi Day')).toHaveCount(0);

  // The filter survives a look at a day.
  await page.locator('.occasion-month a').first().click();
  await expect(page).toHaveURL(/#day$/);
  await page.goBack();
  await expect(button('Professions and industries')).toHaveAttribute('aria-pressed', 'true');

  await button('Religious days').click();
  await expect(title('Pilots Day')).toBeVisible();
  await expect(title('Ashura')).toBeVisible();

  await button('Reset filter').click();
  await expect(button('Public holidays')).toBeFocused();
  await expect(title('Saadi Day')).toBeVisible();
  await expect(title('Tirgan')).toBeVisible();

  await button('Officially confirmed only').click();
  await expect(title('Tirgan')).toHaveCount(0);
  await expect(title('Saadi Day')).toBeVisible();
  await expect(page.getByText('Not every occasion shown')).toHaveCount(0);
  await page.getByRole('searchbox', { name: 'Search occasions' }).fill('Pilots');
  await expect(page.locator('main').getByRole('status')).toContainText('Hidden groups');
  await button('Ancient Iranian festivals').click();
  await page.getByRole('searchbox', { name: 'Search occasions' }).fill('Tirgan');
  await expect(page.locator('main').getByRole('status')).toContainText('with this filter');
});

test('works offline after the first visit', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('December 2026');
  await expect(page.getByText('Offline', { exact: true })).toBeVisible();
  await page.goto('./#converter');
  await expect(page.getByRole('heading', { name: 'Convert a date' })).toBeVisible();
});

test('sends nothing to other hosts', async ({ page }) => {
  const foreign: string[] = [];
  page.on('request', (request) => {
    if (!request.url().startsWith('http://localhost:4173/')) foreign.push(request.url());
  });
  await page.goto('./');
  await page.goto('./#settings');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(foreign).toEqual([]);
});

for (const colorScheme of ['light', 'dark'] as const) {
  for (const language of ['English', 'Persian']) {
    test.describe(`${colorScheme} ${language}`, () => {
      test.use({
        colorScheme,
        ...(language === 'Persian' ? { storageState: { cookies: [], origins: [] } } : {}),
      });
      const check = async (page: Page, views: readonly string[]) => {
        for (const width of [1280, 360]) {
          await page.setViewportSize({ width, height: 800 });
          for (const view of views) {
            await page.goto(`./#${view}`);
            // This page is loaded only when it is needed.
            if (view.startsWith('science')) await expect(page.locator('.science')).toBeVisible();
            const { violations } = await new AxeBuilder({ page }).analyze();
            const found = violations.map(
              ({ id, nodes }) => `${view} ${width} ${id}: ${nodes[0]?.html}`,
            );
            expect(found).toEqual([]);
            const overflow = await page.evaluate(
              () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
            );
            expect(overflow, `${view} at ${width}px`).toBe(0);
          }
        }
      };
      const title = 'has no detectable accessibility problems and does not scroll sideways';
      test(title, ({ page }) =>
        check(page, [
          'month',
          'week',
          'day',
          'agenda',
          'occasions',
          'converter',
          'settings',
          'about',
        ]),
      );
      test(`${title}: explanations`, ({ page }) =>
        check(page, ['science', ...CHAPTERS.map((id) => `science/${id}`)]));
    });
  }
}

test.describe('without the file of a page', () => {
  test.use({ serviceWorkers: 'block' });

  test('stays usable', async ({ page }) => {
    const file = /ScienceView.*\.js/;
    await page.route(file, (route) => route.abort());
    await page.goto('./#science');
    await expect(page.getByRole('alert')).toContainText('could not be loaded');
    await page.unroute(file);
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('How Rojan calculates');
  });
});
