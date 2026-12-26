import { expect, test } from '@playwright/test';

/** Runs in WebKit, with the screen and the name of an iPhone. */
test('leads from the calendar to the guide', async ({ page }) => {
  await page.goto('./');
  const notice = page.getByRole('region', { name: 'Install Rojan' });
  await expect(notice).toContainText('on your iPhone or iPad');
  await notice.getByRole('link', { name: 'How to do it' }).click();
  await expect(page).toHaveURL(/\/en\/install\/$/);
  await expect(page.locator('main h2').first()).toHaveText('iPhone and iPad');
  await expect(page.locator('.install-steps li')).toHaveCount(4);
  await page.goBack();
  await notice.getByRole('button', { name: 'Close' }).click();
  await expect(notice).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('grid')).toBeVisible();
  await expect(notice).toHaveCount(0);
});

test('hides the notice in the installed app', async ({ page }) => {
  await page.addInitScript(() => Object.assign(navigator, { standalone: true }));
  await page.goto('./');
  await expect(page.getByRole('grid')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Install Rojan' })).toHaveCount(0);
  await page.goto('en/install/');
  await expect(page.getByText('You are using the installed app already.')).toBeVisible();
});

test('hands a backup over to other apps', async ({ page }) => {
  await page.addInitScript(() => {
    const share = ({ files }: ShareData) => {
      document.title = files![0]!.name;
      return Promise.reject(new DOMException('closed', 'AbortError'));
    };
    Object.assign(navigator, { canShare: () => true, share });
  });
  await page.goto('./#settings');
  await page.getByRole('button', { name: 'Share', exact: true }).first().click();
  await expect(page).toHaveTitle(/^rojan-backup-.*\.json$/);
  // To close the list is no failure.
  await expect(page.getByText('could not be')).toHaveCount(0);
});

test('fits the screen, and fields do not make it zoom in', async ({ page }) => {
  for (const address of [
    './',
    './#week',
    './#agenda',
    './#settings',
    './#cards',
    'en/converter/',
    'fa/install/',
  ]) {
    await page.goto(address);
    await expect(page.getByRole('main')).not.toBeEmpty();
    const found = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      // Safari zooms in on a field with smaller letters.
      small: [...document.querySelectorAll('input, select, textarea')]
        .filter((field) => !field.matches('[type=checkbox], [type=radio], [type=file]'))
        .filter((field) => parseFloat(getComputedStyle(field).fontSize) < 16)
        .map((field) => field.outerHTML.slice(0, 90)),
    }));
    expect(found, address).toEqual({ overflow: 0, small: [] });
  }
  await page.goto('./');
  await page
    .getByRole('button', { name: /new event|add event/i })
    .first()
    .click();
  const small = await page
    .getByRole('dialog')
    .locator('input:not([type=checkbox]):not([type=radio]), select, textarea')
    .evaluateAll((fields) =>
      fields
        .filter((field) => parseFloat(getComputedStyle(field).fontSize) < 16)
        .map((field) => field.outerHTML.slice(0, 90)),
    );
  expect(small).toEqual([]);
});

test.describe('in Persian', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('puts the example of an empty field on the side where Persian starts', async ({ page }) => {
    for (const [view, field] of [
      ['cards', '.card-search input'],
      ['agenda', '.quick input'],
    ] as const) {
      await page.goto(`./#${view}`);
      const input = page.locator(field).first();
      await expect(input).toHaveCSS('direction', 'rtl');
      await input.fill('Rosen');
      await expect(input).toHaveCSS('direction', 'ltr');
      await input.fill('گل');
      await expect(input).toHaveCSS('direction', 'rtl');
    }
  });
});
