import { CALENDAR_KINDS, type CalendarKind } from '@rojan/calendar-core';
import { EVENT_CATEGORIES, type CalendarEvent, type EventCategory } from '@rojan/calendar-data';
import { LOCALES, type DigitStyle, type Locale } from '@rojan/localization';

export const TIME_ZONES = ['system', 'Asia/Tehran'] as const;
export const DIGIT_STYLES: readonly DigitStyle[] = ['latin', 'persian'];

/** What can be shown or hidden, as on the website. */
export type OccasionGroup = 'holiday' | EventCategory;
export const OCCASION_GROUPS: readonly OccasionGroup[] = ['holiday', ...EVENT_CATEGORIES];

export const occasionGroup = ({ isHoliday, category }: CalendarEvent): OccasionGroup =>
  isHoliday ? 'holiday' : category;

/** Whose day of the month is on the icon. */
export const BADGES = ['off', ...CALENDAR_KINDS] as const;

export interface Settings {
  readonly locale: Locale;
  readonly primary: CalendarKind;
  readonly digits: DigitStyle;
  readonly timeZone: (typeof TIME_ZONES)[number];
  readonly occasions: readonly OccasionGroup[];
  readonly badge: (typeof BADGES)[number];
}

const usualDigits = (locale: Locale): DigitStyle => (locale === 'fa' ? 'persian' : 'latin');

/** What is usual in the language of the browser. */
export function defaultSettings(browserLanguage: string): Settings {
  const locale = LOCALES.find((name) => browserLanguage.toLowerCase().startsWith(name)) ?? 'en';
  return {
    locale,
    // The browser shows the Gregorian date to most people already.
    primary: 'solar-hijri',
    digits: usualDigits(locale),
    timeZone: 'system',
    // There are many of the others, and few of them matter to everyone.
    occasions: ['holiday', 'national', 'religious', 'ancient'],
    badge: 'solar-hijri',
  };
}

/** Another language with its digits, unless the user has chosen others. */
export const switchLanguage = (settings: Settings, locale: Locale): Settings => ({
  ...settings,
  locale,
  digits: settings.digits === usualDigits(settings.locale) ? usualDigits(locale) : settings.digits,
});

/** Accepts stored data of any shape and replaces everything invalid with the default. */
export function parseSettings(value: unknown, defaults: Settings): Settings {
  const stored = (typeof value === 'object' && value !== null ? value : {}) as Record<
    string,
    unknown
  >;
  const one = <T>(key: keyof Settings, allowed: readonly T[], fallback: T): T =>
    allowed.includes(stored[key] as T) ? (stored[key] as T) : fallback;
  const { occasions } = stored;
  return {
    locale: one('locale', LOCALES, defaults.locale),
    primary: one('primary', CALENDAR_KINDS, defaults.primary),
    digits: one('digits', DIGIT_STYLES, defaults.digits),
    timeZone: one('timeZone', TIME_ZONES, defaults.timeZone),
    occasions: Array.isArray(occasions)
      ? OCCASION_GROUPS.filter((group) => occasions.includes(group))
      : defaults.occasions,
    badge: one('badge', BADGES, defaults.badge),
  };
}

export const zoneOf = ({ timeZone }: Settings): string | undefined =>
  timeZone === 'system' ? undefined : timeZone;
