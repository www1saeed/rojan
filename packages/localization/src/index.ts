import type { CalendarDate, CalendarKind, Weekday } from '@rojan/calendar-core';
import { formatDigits, type DigitStyle } from './digits';
import { MESSAGES, type MessageKey } from './messages';
import { MONTH_NAMES, SHORT_WEEKDAY_NAMES, WEEKDAY_NAMES } from './names';

export { parseInteger, type DigitStyle } from './digits';
export type { MessageKey } from './messages';

export type Locale = 'fa' | 'en' | 'de';
export const LOCALES: readonly Locale[] = ['fa', 'en', 'de'];
export const LOCALE_NAMES: Record<Locale, string> = { fa: 'فارسی', en: 'English', de: 'Deutsch' };
export const direction = (locale: Locale): 'rtl' | 'ltr' => (locale === 'fa' ? 'rtl' : 'ltr');

/** The first supported language of a preference list such as navigator.languages. */
export const pickLocale = (languages: readonly string[]): Locale =>
  languages
    .map((tag) => tag.toLowerCase().split('-')[0])
    .find((tag): tag is Locale => LOCALES.includes(tag as Locale)) ?? 'en';

export interface Localizer {
  readonly locale: Locale;
  /** Numbers are written in the chosen digits; text values stay as they are. */
  text(key: MessageKey, values?: Record<string, number | string>): string;
  /** Number without grouping, as used for days and years. */
  number(value: number | string): string;
  monthName(calendar: CalendarKind, month: number): string;
  monthNames(calendar: CalendarKind): readonly string[];
  weekday(weekday: Weekday, style?: 'long' | 'short'): string;
  /** Day, month and year. */
  date(date: CalendarDate): string;
  dayAndMonth(date: CalendarDate): string;
  monthAndYear(date: Pick<CalendarDate, 'calendar' | 'year' | 'month'>): string;
}

/** Language and digits are independent, so German text with Persian digits is possible. */
export function createLocalizer(locale: Locale, digits: DigitStyle): Localizer {
  const number = (value: number | string): string => formatDigits(value, digits);
  const monthName = (calendar: CalendarKind, month: number): string =>
    MONTH_NAMES[locale][calendar][month - 1]!;
  const dayAndMonth = ({ calendar, month, day }: CalendarDate): string =>
    `${number(day)}${locale === 'de' ? '.' : ''} ${monthName(calendar, month)}`;

  return {
    locale,
    number,
    monthName,
    dayAndMonth,
    text: (key, values = {}) =>
      MESSAGES[locale][key].replace(/\{(\w+)\}/g, (match, name: string) => {
        const value = values[name];
        if (value === undefined) return match;
        return typeof value === 'number' ? number(value) : value;
      }),
    monthNames: (calendar) => MONTH_NAMES[locale][calendar],
    weekday: (weekday, style = 'long') =>
      (style === 'long' ? WEEKDAY_NAMES : SHORT_WEEKDAY_NAMES)[locale][weekday]!,
    date: (date) => `${dayAndMonth(date)} ${number(date.year)}`,
    monthAndYear: ({ calendar, year, month }) => `${monthName(calendar, month)} ${number(year)}`,
  };
}
