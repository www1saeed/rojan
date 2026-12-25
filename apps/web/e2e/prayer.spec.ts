import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-24T12:00:00Z'));
});

test('shows the prayer times of a chosen city', async ({ page }) => {
  await page.goto('./#day');
  const times = page.getByRole('region', { name: /Prayer times/ });
  await expect(page.getByRole('region', { name: 'Selected day' })).toBeVisible();
  await expect(times).toHaveCount(0);

  await page.goto('./#settings');
  await page.getByRole('searchbox', { name: 'Search for a city' }).fill('teheran');
  await page.getByRole('button', { name: /^Tehran/ }).click();
  await expect(page.getByRole('combobox', { name: 'Method' })).toHaveValue('tehran');
  await expect(page.getByRole('combobox', { name: 'Short nights' })).toHaveCount(0);

  await page.goto('./#day');
  await expect(times).toContainText('Tehran');
  await expect(times.getByRole('definition').first()).toHaveText('05:41');
  await expect(times.getByRole('definition')).toHaveCount(6);
  // 15:30 in Tehran.
  await expect(times.locator('.next')).toContainText('Sunset');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test.describe('location', () => {
  test.use({
    permissions: ['geolocation'],
    geolocation: { latitude: 52.520008, longitude: 13.404954 },
  });
  test('uses the approximate location of the device', async ({ page }) => {
    await page.goto('./#settings');
    await page.getByRole('button', { name: 'Use my location' }).click();
    await expect(page.locator('.place')).toContainText('Berlin');
    await page.getByRole('combobox', { name: 'Method' }).selectOption('muslim-world-league');
    await expect(page.getByRole('combobox', { name: 'Short nights' })).toBeVisible();
    const stored = await page.evaluate(() => localStorage.getItem('rojan.settings'));
    expect(JSON.parse(stored ?? '{}')).toMatchObject({
      prayerPlace: { latitude: 52.52, longitude: 13.4 },
    });
    await page.goto('./#day');
    await expect(page.getByRole('region', { name: /Prayer times/ })).toContainText('Isha');
  });

  test('has a general name far from any city', async ({ page, context }) => {
    await context.setGeolocation({ latitude: 33.5, longitude: 55.5 });
    await page.goto('./#settings');
    await page.getByRole('button', { name: 'Use my location' }).click();
    await expect(page.locator('.place')).toContainText('Place of residence');
  });
});

test('says so when the location is not available', async ({ page }) => {
  await page.goto('./#settings');
  await page.getByRole('button', { name: 'Use my location' }).click();
  await expect(page.getByText('Your location is not available.')).toBeVisible();
});

test('a late location changes nothing else', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (found) => {
      Object.assign(window, {
        answer: () => found({ coords: { latitude: 35.7, longitude: 51.4 } } as GeolocationPosition),
      });
    };
  });
  const answer = () => page.evaluate(() => (window as unknown as { answer(): void }).answer());
  await page.goto('./#settings');
  await page.getByRole('button', { name: 'Use my location' }).click();
  await page.getByRole('combobox', { name: 'Main calendar' }).selectOption('solar-hijri');
  await answer();
  await expect(page.locator('.place')).toContainText('Tehran');
  await expect(page.getByRole('region', { name: 'Prayer times' })).toBeFocused();
  await expect(page.getByRole('combobox', { name: 'Main calendar' })).toHaveValue('solar-hijri');

  await page.getByRole('button', { name: 'Remove' }).click();
  await page.getByRole('button', { name: 'Use my location' }).click();
  await page.getByRole('searchbox', { name: 'Search for a city' }).fill('teheran');
  await page.getByRole('button', { name: /^Tehran/ }).click();
  await answer();
  await expect(page.locator('.place')).toContainText('Tehran');
});
