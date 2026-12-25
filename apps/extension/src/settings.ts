import type { CalendarKind } from '@rojan/calendar-core';
import type { DigitStyle, Locale } from '@rojan/localization';

export interface Settings {
  readonly locale: Locale;
  readonly primary: CalendarKind;
  readonly digits: DigitStyle;
}

const LANGUAGES: readonly Locale[] = ['fa', 'de'];

/** What is usual in the language of the browser. */
export function defaultSettings(browserLanguage: string): Settings {
  const locale = LANGUAGES.find((name) => browserLanguage.toLowerCase().startsWith(name)) ?? 'en';
  return {
    locale,
    // The browser shows the Gregorian date to most people already.
    primary: 'solar-hijri',
    digits: locale === 'fa' ? 'persian' : 'latin',
  };
}
