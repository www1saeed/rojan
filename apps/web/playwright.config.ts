import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4173',
    locale: 'en-GB',
    // The app starts in Persian; the tests read English texts unless they say otherwise.
    storageState: {
      cookies: [],
      origins: [
        {
          origin: 'http://localhost:4173',
          localStorage: [
            {
              name: 'rojan.settings',
              value: JSON.stringify({
                locale: 'en',
                primary: 'gregorian',
                digits: 'latin',
                weekStart: 1,
                // These depend on the day on which the tests run. They have tests of their own.
                themesOff: [
                  'mourning',
                  'religious',
                  'birthday',
                  'persian',
                  'national',
                  'christian',
                  'international',
                ],
              }),
            },
          ],
        },
      ],
    },
    timezoneId: 'Europe/Berlin',
    actionTimeout: 5_000,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: 'iphone.spec.ts',
      // Local runs use the installed Edge, so that no browser download is needed. CI needs the full
      // Chromium, because the default headless shell always denies notifications.
      use: { ...devices['Desktop Chrome'], channel: process.env.CI ? 'chromium' : 'msedge' },
    },
    {
      name: 'iphone',
      testMatch: 'iphone.spec.ts',
      use: { ...devices['iPhone 15'], locale: 'en-GB' },
    },
  ],
  webServer: {
    command: 'pnpm preview',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
});
