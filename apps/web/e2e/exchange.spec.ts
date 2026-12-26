import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const events = (page: Page) => page.locator('.events li');

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-24T12:00:00Z'));
});

async function add(page: Page, title: string, fill?: () => Promise<unknown>) {
  await page.goto('./#day');
  await button(page, 'New event').click();
  await page.getByRole('textbox', { name: 'Title' }).fill(title);
  await fill?.();
  await button(page, 'Save').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}
const choose = (page: Page, name: string, option: string) =>
  page.getByRole('combobox', { name, exact: true }).selectOption(option);

async function saved(page: Page, name: string, type = 'ics') {
  const downloading = page.waitForEvent('download');
  await button(page, name).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe(`rojan-2026-12-24.${type}`);
  return readFile(await download.path(), 'utf8');
}

const open = (page: Page, text: string, encoding: BufferEncoding = 'utf8') =>
  page.getByLabel('Open a calendar file').setInputFiles({
    name: 'work.ics',
    mimeType: 'text/calendar',
    buffer: Buffer.from(text, encoding),
  });
const calendar = (...events: string[][]) =>
  [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    ...events.flatMap((lines) => ['BEGIN:VEVENT', ...lines, 'END:VEVENT']),
    'END:VCALENDAR',
  ].join('\r\n');

test('previews and imports a calendar file, and can undo it', async ({ page }) => {
  await page.goto('./#settings');
  const file = calendar(
    [
      'UID:1',
      'SUMMARY:Lunch <img src=x onerror=alert(1)>',
      'DTSTART;TZID=W. Europe Standard Time:20261224T120000',
      'DTEND;TZID=W. Europe Standard Time:20261224T130000',
      'ATTENDEE:mailto:a@example.org',
      'CATEGORIES:Work',
    ],
    ['UID:2', 'SUMMARY:Board', 'DTSTART:20261224T120000Z', 'RRULE:FREQ=MONTHLY;BYDAY=-2TH'],
  );
  await open(page, file);
  const facts = page.locator('.restore dd');
  await expect(facts).toHaveText(['1', '0', '0', '1']);
  const notes = page.locator('.import-notes');
  await expect(notes.nth(0)).toHaveText('Board: this kind of repetition is not supported');
  await expect(notes.nth(1)).toHaveText('ATTENDEE (1)');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await button(page, 'Import').click();
  await expect(page.getByText('Imported events: 1.')).toBeVisible();

  await open(page, file);
  await expect(facts).toHaveText(['0', '0', '1', '1']);
  await expect(button(page, 'Import')).toBeDisabled();
  await page.goto('./#day');
  await expect(events(page)).toHaveText(['12:00–13:00Lunch <img src=x onerror=alert(1)>Work']);
  await button(page, 'Undo').click();
  await expect(events(page)).toHaveCount(0);
});

test('fits long names on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('./#settings');
  const long = 'Name'.repeat(40);
  await open(
    page,
    calendar(
      ['UID:1', 'SUMMARY:A', 'DTSTART:20261224T120000', `${long}:1`],
      ['UID:2', `SUMMARY:${long}`, 'DTSTART:1'],
    ),
  );
  await expect(page.locator('.import-notes')).toHaveCount(2);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});

test('changes nothing for a file that is no calendar', async ({ page }) => {
  await page.goto('./#settings');
  await open(page, '<html></html>');
  await expect(page.getByRole('alert').filter({ hasText: 'not a calendar file' })).toBeVisible();
  const text = calendar(['UID:1', 'SUMMARY:Köln', 'DTSTART:20261224T120000Z']);
  await open(page, text, 'latin1');
  await expect(page.getByRole('alert').filter({ hasText: 'not stored as UTF-8' })).toBeVisible();
  await page.evaluate(() => {
    File.prototype.arrayBuffer = () => Promise.reject(new Error('gone'));
  });
  await open(page, text);
  await expect(page.getByRole('alert').filter({ hasText: 'could not be read' })).toBeVisible();
  await expect(button(page, 'Import')).toHaveCount(0);
});

test('exports all events or a single one', async ({ page }) => {
  await add(page, 'Plain');
  await add(page, 'Course', () => choose(page, 'Repeat', 'Weekly'));
  await add(page, 'Birthday', async () => {
    await choose(page, 'Enter dates in', 'Solar Hijri');
    await choose(page, 'Repeat', 'Yearly');
  });
  await page.goto('./#settings');
  await expect(page.getByText('Contains 3 events with their reminders')).toBeVisible();
  await expect(page.getByText('other calendars understand: 1.')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  const file = await saved(page, 'Save calendar file');
  expect(file.match(/^SUMMARY:.*$/gm)).toEqual(
    expect.arrayContaining(['SUMMARY:Plain', 'SUMMARY:Course', 'SUMMARY:Birthday']),
  );
  expect(file).toContain('RRULE:FREQ=WEEKLY');

  await page.goto('./#day');
  await events(page).getByRole('button', { name: 'Birthday' }).click();
  const birthday = await saved(page, 'Save as calendar file');
  // Today and the five years after it.
  expect(birthday.match(/^SUMMARY:.*$/gm)).toHaveLength(6);
  await expect(page.getByRole('dialog')).toContainText('Saved as single events for the next 5');
  await button(page, 'Cancel').click();

  await events(page).getByRole('button', { name: 'Plain' }).click();
  const single = await saved(page, 'Save as calendar file');
  expect(single.match(/^SUMMARY:.*$/gm)).toEqual(['SUMMARY:Plain']);
});

test('saves nothing if a series has no dates left', async ({ page }) => {
  await add(page, 'Course', async () => {
    await choose(page, 'Enter dates in', 'Solar Hijri');
    await choose(page, 'Repeat', 'Monthly');
    await choose(page, 'Ends', 'After a number of times');
    await page.getByRole('textbox', { name: 'Number of times' }).fill('1');
  });
  await page.clock.setFixedTime(new Date('2027-03-01T12:00:00Z'));
  await page.goto('./#settings');
  await page.reload();
  await expect(button(page, 'Save calendar file')).toBeDisabled();
  await expect(page.getByText('no dates from today on')).toBeVisible();
});

test('saves the events as a table for a spreadsheet', async ({ page }) => {
  await add(page, '=1+1');
  await page.goto('./#settings');
  const lines = (await saved(page, 'Save as table (CSV)', 'csv')).split('\r\n');
  expect(lines).toHaveLength(3);
  expect(lines[1]).toContain(`"'=1+1","2026-12-24"`);
});
