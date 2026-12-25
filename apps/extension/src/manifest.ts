import type { Locale } from '@rojan/localization';
import brand from '../../../config/brand.json' with { type: 'json' };
import packageJson from '../package.json' with { type: 'json' };

/** Shown by the browser and in the stores, which allow 75 and 132 characters. */
export const STORE_TEXTS: Record<Locale, { name: string; description: string }> = {
  en: {
    name: 'Rojan – Persian calendar',
    description:
      'Today in the Solar Hijri, Gregorian and Lunar Hijri calendars, with holidays of Iran. Works offline.',
  },
  de: {
    name: 'Rojan – Persischer Kalender',
    description:
      'Das heutige Datum in Solar-Hidschri, Gregorianisch und Mondkalender, mit Feiertagen im Iran. Auch offline.',
  },
  fa: {
    name: 'روژان – تقویم ایرانی',
    description:
      'تاریخ امروز به شمسی، میلادی و قمری، همراه با تعطیلات رسمی ایران. بدون اینترنت هم کار می‌کند.',
  },
};

const icons = Object.fromEntries([16, 32, 48, 128].map((size) => [size, `icons/${size}.png`]));

export const BROWSERS = ['chrome', 'firefox'] as const;
export type BrowserName = (typeof BROWSERS)[number];

/** The oldest versions that are supported; both have been out for some time. */
export const OLDEST = { chrome: '123', firefox: '142.0' } as const;

/** Edge and other browsers that are based on Chromium use the one for Chrome. */
export const manifestFor = (browser: BrowserName) => ({
  manifest_version: 3,
  name: '__MSG_name__',
  description: '__MSG_description__',
  version: packageJson.version,
  homepage_url: brand.url,
  default_locale: 'en',
  icons,
  permissions: ['storage', 'alarms'],
  action: { default_popup: 'popup.html', default_icon: icons, default_title: '__MSG_name__' },
  ...(browser === 'chrome'
    ? {
        minimum_chrome_version: OLDEST.chrome,
        background: { service_worker: 'background.js', type: 'module' },
      }
    : {
        background: { scripts: ['background.js'], type: 'module' },
        browser_specific_settings: {
          gecko: {
            // Has the form of an e-mail address, but is only a name. It must never change.
            id: 'rojan@rojan.1irani.com',
            strict_min_version: OLDEST.firefox,
            data_collection_permissions: { required: ['none'] },
          },
        },
      }),
});
