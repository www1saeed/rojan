import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { checkAccessibility } from './accessibility';

test('counts down to the new year and then greets', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-03-19T19:24:40Z') });
  await page.goto('./');
  await page.getByRole('link', { name: /When the Persian new year begins/ }).click();
  await expect(page).toHaveURL(/\/en\/nowruz\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nowruz 1406');
  const timer = page.getByRole('timer');
  await expect(timer).toHaveText(/1 day\s*01 hour\s*00 minutes\s*0\d seconds/);
  await expect(page.getByRole('article')).toContainText('Saturday, 20 March 2027, at 23:54:43');
  await expect(page.getByRole('article')).toContainText(
    'Where you are: Saturday, 20 March 2027, 21:24',
  );
  await expect(page.getByRole('row', { name: /Kabul/ })).toContainText(/Sunday, 21 March\s*00:54/);
  await expect(page.getByRole('row', { name: /^1407/ })).toContainText('about 05:46');

  await page.clock.fastForward('25:01:00');
  await expect(timer).toHaveCount(0);
  await expect(page.getByText('Happy Nowruz! The year 1406 has begun.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add to my events' })).toHaveCount(0);
});

test('shows the time in any city', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-24T12:00:00Z'));
  await page.goto('en/nowruz/');
  await page.getByRole('searchbox').fill('Tokyo');
  await page.getByRole('button', { name: /^Tokyo/ }).click();
  await expect(page.getByRole('row', { name: /Tokyo/ })).toContainText(/Sunday, 21 March\s*05:24/);
  await expect(page.getByRole('searchbox')).toHaveValue('');
});

test('puts the moment into the events and into a file', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-24T12:00:00Z'));
  await page.goto('en/nowruz/');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save for another calendar' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('nowruz-1406.ics');
  const text = await readFile(await file.path(), 'utf8');
  expect(text).toContain('SUMMARY:Nowruz 1406: the year begins');
  expect(text).toMatch(/DTSTART[^\r\n]*20270320T(235400|202400Z)/);
  expect(text.match(/BEGIN:VALARM/g)).toHaveLength(2);

  await page.getByRole('button', { name: 'Add to my events' }).click();
  await expect(page.getByRole('button', { name: 'In your events' })).toBeDisabled();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('button', { name: 'Add to my events' })).toBeEnabled();
});

test('counts down on the start page, greets, and can be hidden', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-02-18T12:00:00Z') });
  await page.goto('./');
  const notice = page.getByRole('region', { name: 'Nowruz 1406' });
  await expect(page.getByRole('grid')).toBeVisible();
  await expect(notice).toHaveCount(0);

  await page.clock.setSystemTime(new Date('2027-03-10T12:00:00Z'));
  await page.reload();
  await expect(notice).toContainText('Nowruz 1406 begins in 10 days');
  expect((await new AxeBuilder({ page }).include('.nowruz-notice').analyze()).violations).toEqual(
    [],
  );
  await notice.getByRole('button', { name: 'Remind me' }).click();
  await expect(notice.getByRole('button', { name: 'In your events' })).toBeDisabled();
  await notice.getByRole('button', { name: 'Close' }).click();
  await expect(notice).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('grid')).toBeVisible();
  await expect(notice).toHaveCount(0);

  // The greeting is something else than the countdown.
  await page.clock.setSystemTime(new Date('2027-03-21T09:00:00Z'));
  await page.reload();
  await expect(notice).toContainText('Nowruz 1406 has begun. Happy new year!');
});

test('names what is on the table when it is tapped', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-24T12:00:00Z'));
  await page.goto('en/nowruz/');
  const garlic = page.getByRole('button', { name: '6 Sir: garlic' });
  await garlic.click();
  await expect(garlic).toHaveAttribute('aria-pressed', 'true');
  const found = page.getByRole('listitem').filter({ hasText: 'garlic' });
  await expect(found).toHaveAttribute('data-chosen', 'true');
  await expect(found).toBeInViewport();
  const article = page.getByRole('article');
  await expect(article).toContainText('For Nowruz 1406: Tuesday, 16 March 2027');
  await expect(article).toContainText('For Nowruz 1406: Friday, 2 April 2027');
});

test('gives search engines the questions and the moment', async ({ request }) => {
  const html = await (await request.get('de/nowruz/')).text();
  const data = JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/.exec(html)![1]!);
  const [page, path] = data['@graph'];
  expect(path.itemListElement).toHaveLength(2);
  expect(page.mainEntity).toHaveLength(5);
  for (const { name, acceptedAnswer } of page.mainEntity) {
    // Only what visitors can read as well.
    expect(html).toContain(name);
    expect(html).toContain(acceptedAnswer.text);
    expect(name + acceptedAnswer.text).not.toMatch(/[{}]/);
  }
  expect(page.about.startDate).toMatch(/^\d{4}-03-\d\dT/);
});

checkAccessibility(['nowruz']);
