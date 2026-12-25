import type { Locale } from '@rojan/localization';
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

export const manifest = {
  manifest_version: 3,
  name: '__MSG_name__',
  description: '__MSG_description__',
  version: packageJson.version,
  default_locale: 'en',
  icons,
  permissions: ['storage', 'alarms'],
  background: { service_worker: 'background.js', type: 'module' },
  action: { default_popup: 'popup.html', default_icon: icons, default_title: '__MSG_name__' },
  minimum_chrome_version: '123',
};
