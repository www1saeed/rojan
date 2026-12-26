import { expect, test } from '@playwright/test';
import release from '../../../config/android-release.json' with { type: 'json' };
import { checkAccessibility } from './accessibility';

test('installs with a button where the browser allows it', async ({ page }) => {
  await page.goto('en/install/');
  const button = page.getByRole('button', { name: 'Install now' });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Install Rojan');
  await expect(button).toHaveCount(0);
  await page.evaluate(() => {
    const prompt = () => {
      document.title = 'asked';
      return Promise.resolve();
    };
    window.dispatchEvent(Object.assign(new Event('beforeinstallprompt'), { prompt }));
  });
  await button.click();
  await expect(page).toHaveTitle('asked');
  await expect(button).toHaveCount(0);
});

test('offers the file for Android with its checksum', async ({ page }) => {
  await page.goto('en/install/');
  const link = page.getByRole('link', { name: `Download Rojan ${release.version} for Android` });
  await expect(link).toHaveAttribute('href', release.url);
  await page.getByText('Checksum of the file').click();
  await expect(page.getByText(release.sha256)).toBeVisible();
  // The one in use comes first.
  await expect(page.locator('main h2').first()).toHaveText('Computer');
});

test('says nothing about installing on a computer', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('grid')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Install Rojan' })).toHaveCount(0);
});

test('starts in the language in which it was installed', async ({ page, request }) => {
  await page.goto('./');
  const manifest = page.locator('link[rel="manifest"]');
  await expect(manifest).toHaveAttribute('href', '/manifest-en.webmanifest');
  await page.getByRole('button', { name: 'Deutsch' }).click();
  await expect(manifest).toHaveAttribute('href', '/manifest-de.webmanifest');
  const ids = new Set<string>();
  for (const [file, start] of [
    ['manifest.webmanifest', '.'],
    ['manifest-de.webmanifest', '/de/'],
    ['manifest-en.webmanifest', '/en/'],
  ] as const) {
    const content = (await (await request.get(file)).json()) as Record<string, string>;
    expect(content).toMatchObject({ start_url: start, display: 'standalone' });
    ids.add(content['id']!);
  }
  expect([...ids]).toEqual(['/']);
});

checkAccessibility(['install']);
