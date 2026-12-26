import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-24T12:00:00Z'));
});

const field = (page: Page, name: string) =>
  page
    .getByRole('combobox', { name, exact: true })
    .or(page.getByRole('textbox', { name, exact: true }))
    .or(page.getByRole('checkbox', { name, exact: true }))
    .or(page.getByLabel(name, { exact: true }).and(page.locator('input[type=time]')));
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const details = (page: Page) => page.getByRole('region', { name: 'Selected day' });

async function newEvent(page: Page, title: string, fill?: () => Promise<void>) {
  await details(page).getByRole('button', { name: 'New event' }).click();
  await field(page, 'Title').fill(title);
  await fill?.();
  await button(page, 'Save').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

test('creates, edits, deletes and restores an event, and keeps it after a reload', async ({
  page,
}) => {
  await page.goto('./');
  await newEvent(page, 'Dentist <b>1</b>', async () => {
    await field(page, 'All day').uncheck();
    await field(page, 'Start time').fill('10:15');
    await field(page, 'End time').fill('11:00');
  });
  await page.reload();
  const entry = details(page).getByRole('button', { name: /Dentist/ });
  await expect(entry).toContainText('10:15–11:00');
  await expect(entry).toContainText('Dentist <b>1</b>');
  await entry.click();
  await field(page, 'Title').fill('Doctor');
  await button(page, 'Save').click();
  await details(page)
    .getByRole('button', { name: /Doctor/ })
    .click();
  await button(page, 'Delete').click();
  await expect(details(page)).toContainText('No events on this day.');
  await button(page, 'Undo').click();
  await expect(details(page).getByRole('button', { name: /Doctor/ })).toBeVisible();
  await page.reload();
  await expect(details(page).getByRole('button', { name: /Doctor/ })).toBeVisible();
});

test('repeats a Persian date yearly, whatever calendar is shown', async ({ page }) => {
  await page.goto('./');
  await newEvent(page, 'Birthday', async () => {
    await field(page, 'Enter dates in').selectOption('Solar Hijri');
    const start = page.getByRole('group', { name: 'Start' });
    await start.getByRole('textbox', { name: 'Year' }).fill('1403');
    await start.getByRole('combobox', { name: 'Month' }).selectOption('Esfand');
    await start.getByRole('textbox', { name: 'Day' }).fill('30');
    await field(page, 'Repeat').selectOption('Yearly');
    await expect(field(page, 'If a month lacks this day')).toHaveValue('last-valid-day');
  });
  await page.goto('./#agenda');
  const agenda = page.locator('.agenda');
  await expect(agenda.getByRole('heading')).toHaveText('Saturday, 20 March 2027');
  await field(page, 'Year').selectOption('2029');
  await field(page, 'Month').selectOption('February');
  // 1407 is a common year, so its last day is 29 Esfand.
  await expect(agenda.getByRole('heading')).toHaveText('Monday, 19 March 2029');
});

test('hides the tooltip of a pressed button and shows focused fields above the buttons', async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 500 });
  await page.goto('./');
  await newEvent(page, 'Dentist');
  await page.keyboard.press('Tab');
  await button(page, 'Close').focus();
  await expect(page.locator('.tooltip')).toHaveText('Close');
  await expect(page.locator('.tooltip')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(button(page, 'Close')).toHaveCount(0);
  await expect(page.locator('.tooltip')).toBeHidden();

  await details(page).getByRole('button', { name: 'New event' }).click();
  const hidden = () =>
    page.evaluate(() => {
      const bar = document.querySelector('.actions.sticky')!;
      const active = document.activeElement!;
      const covered = active.getBoundingClientRect().bottom > bar.getBoundingClientRect().top;
      return !bar.contains(active) && covered;
    });
  for (let i = 0; i < 12; i++) {
    expect(await hidden()).toBe(false);
    await page.keyboard.press('Tab');
  }
});

test('links the place of an event to a map or to its address', async ({ page }) => {
  await page.goto('./#day');
  for (const [title, location] of [
    ['Tea', 'میدان آزادی، تهران'],
    ['Call', 'https://meet.example.org/abc'],
  ] as const) {
    await page.getByRole('button', { name: 'New event' }).click();
    await page.getByRole('textbox', { name: 'Title' }).fill(title);
    await page.getByRole('textbox', { name: 'Location' }).fill(location);
    await page.getByRole('button', { name: 'Save' }).click();
    // The form shows the same link until it is closed.
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  const map = page.getByRole('link', { name: /^Show in map/ });
  await expect(map).toHaveAttribute(
    'href',
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('میدان آزادی، تهران')}`,
  );
  await expect(page.getByRole('link', { name: /^Open link/ })).toHaveAttribute(
    'href',
    'https://meet.example.org/abc',
  );
});

test('repeats on several weekdays', async ({ page }) => {
  await page.goto('./');
  await newEvent(page, 'Course', async () => {
    await field(page, 'Repeat').selectOption('Weekly');
    // The event starts on a Thursday.
    await expect(field(page, 'Thursday')).toBeChecked();
    await expect(field(page, 'Thursday')).toBeDisabled();
    await field(page, 'Monday').check();
  });
  await page.goto('./#agenda');
  const headings = page.locator('.agenda').getByRole('heading');
  await expect(headings.nth(0)).toHaveText('Thursday, 24 December 2026');
  await expect(headings.nth(1)).toHaveText('Monday, 28 December 2026');
  await expect(headings.nth(2)).toHaveText('Thursday, 31 December 2026');
});

test('changes and deletes single occurrences of a series', async ({ page }) => {
  await page.goto('./');
  await newEvent(page, 'Course', () => field(page, 'Repeat').selectOption('Weekly').then());
  const day = (name: RegExp) => page.getByRole('grid').getByRole('button', { name });
  await day(/^Thursday, 31 December 2026/).click();
  await details(page).getByRole('button', { name: 'Course' }).click();
  await button(page, 'Edit only this one').click();
  await field(page, 'Title').fill('Course party');
  await button(page, 'Save').click();
  await expect(details(page).locator('.events li')).toHaveText(['Course party']);
  await day(/^Thursday, 24 December 2026/).click();
  await details(page).getByRole('button', { name: 'Course' }).click();
  await button(page, 'Delete only this one').click();
  await expect(details(page)).toContainText('No events on this day.');
  await button(page, 'Next').click();
  await day(/^Thursday, 7 January 2027/).click();
  await expect(details(page).locator('.events li')).toHaveText(['Course']);
  await details(page).getByRole('button', { name: 'Course' }).click();
  await button(page, 'Delete the series').click();
  await day(/^Thursday, 31 December 2026/).click();
  await expect(details(page).locator('.events li')).toHaveText(['Course party']);
});

test('names problems and protects typed text from Escape', async ({ page }) => {
  await page.goto('./');
  const open = details(page).getByRole('button', { name: 'New event' });
  await open.click();
  await expect(field(page, 'Title')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(open).toBeFocused();
  await open.click();
  await button(page, 'Save').click();
  await expect(page.getByRole('alert')).toHaveText('Please enter a title.');
  await field(page, 'Title').fill('Trip');
  await page.keyboard.press('Escape');
  await expect(field(page, 'Title')).toHaveValue('Trip');
  await page.getByRole('group', { name: 'End' }).getByRole('textbox', { name: 'Day' }).fill('23');
  await button(page, 'Save').click();
  await expect(page.getByRole('alert')).toHaveText('The end is before the start.');
  await button(page, 'Cancel').click();
  await expect(details(page)).toContainText('No events on this day.');
});

test('categories: create, use, rename, delete without losing events', async ({ page }) => {
  await page.goto('./#settings');
  await field(page, 'New category').fill('Family');
  await button(page, 'Add').click();
  await expect(field(page, 'Category name')).toHaveValue('Family');
  await page.goto('./#day');
  await newEvent(page, 'Dinner', () => field(page, 'Category').selectOption('Family').then());
  await expect(details(page).locator('.events li')).toHaveAttribute('data-color', 'blue');
  await page.goto('./#settings');
  await field(page, 'Category name').fill('Home');
  await field(page, 'Category name').press('Tab');
  await button(page, 'Delete “Home”').click();
  await page.goto('./#day');
  await expect(details(page).locator('.events li')).toHaveText(['Dinner']);
  await button(page, 'Undo').click();
  await expect(details(page).locator('.events li')).toContainText('Home');
});

test('works offline and keeps two tabs in step', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  const other = await context.newPage();
  await other.clock.setFixedTime(new Date('2026-12-24T12:00:00Z'));
  await other.goto('./');
  await context.setOffline(true);
  await newEvent(page, 'Offline event');
  await expect(details(other)).toContainText('Offline event');
  await page.reload();
  await expect(details(page)).toContainText('Offline event');
});

for (const colorScheme of ['light', 'dark'] as const) {
  for (const language of ['English', 'Persian']) {
    test.describe(`form ${colorScheme} ${language}`, () => {
      test.use({
        colorScheme,
        ...(language === 'Persian' ? { storageState: { cookies: [], origins: [] } } : {}),
      });
      test('is accessible and fits every width', async ({ page }) => {
        await page.goto('./#day');
        const open = page.locator('.section-head button');
        await open.click();
        await page.locator('.event-form input').first().fill('A rather long title '.repeat(5));
        await page.locator('.event-form button[type=submit]').click();
        await page.locator('.events button').click();
        await page.locator('.event-form .check input').first().uncheck();
        await page.locator('.event-form select:has(option[value=yearly])').selectOption('yearly');
        const check = async (state: string) => {
          for (const width of [1280, 360]) {
            await page.setViewportSize({ width, height: 800 });
            const { violations } = await new AxeBuilder({ page }).analyze();
            expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
            const overflow = await page.evaluate(() =>
              Math.max(
                ...[document.documentElement, document.querySelector('dialog')]
                  .filter((e) => e !== null)
                  .map((e) => e.scrollWidth - e.clientWidth),
              ),
            );
            expect(overflow, `${state} at ${width}px`).toBeLessThanOrEqual(0);
          }
        };
        await check('form');
        await page.locator('.event-form button[type=submit]').click();
        for (const view of ['month', 'week', 'day', 'agenda']) {
          await page.goto(`./#${view}`);
          await check(view);
        }
        await page.locator('.events button').first().click();
        await check('choices');
      });
    });
  }
}

test('finds events in the agenda, also those that are over', async ({ page }) => {
  await page.goto('./');
  await newEvent(page, 'Dentist', () => field(page, 'Location').fill('Main Street'));
  await page.goto('./#month');
  await page.getByRole('button', { name: /^Tuesday, 1 December 2026/ }).click();
  await newEvent(page, 'Dentist before');
  await page.goto('./#agenda');
  const search = page.getByRole('searchbox', { name: 'Search your events' });
  await search.fill('dentist');
  const headings = page.locator('.agenda').getByRole('heading');
  await expect(headings).toHaveText(['24 December 2026', '1 December 2026over']);
  await search.fill('street');
  await expect(headings).toHaveCount(1);
  await page.getByRole('button', { name: /Dentist/ }).click();
  await expect(field(page, 'Title')).toHaveValue('Dentist');
  await button(page, 'Cancel').click();
  await search.fill('nothing like this');
  await expect(page.getByText('Nothing found.')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
