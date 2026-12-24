import type { CalendarDate } from '@rojan/calendar-core';
import { describe, expect, it } from 'vitest';
import { createLocalizer, LOCALES, parseInteger, pickLocale } from '../src/index';
import { MESSAGES } from '../src/messages';
import { MONTH_NAMES, SHORT_WEEKDAY_NAMES, WEEKDAY_NAMES } from '../src/names';

const nowruz: CalendarDate = { calendar: 'solar-hijri', year: 1405, month: 1, day: 1 };

describe('localizer', () => {
  it('keeps language, calendar and digits independent', () => {
    expect(createLocalizer('fa', 'persian').date(nowruz)).toBe('۱ فروردین ۱۴۰۵');
    expect(createLocalizer('fa', 'latin').date(nowruz)).toBe('1 فروردین 1405');
    expect(createLocalizer('de', 'persian').date(nowruz)).toBe('۱. Farwardin ۱۴۰۵');
    expect(createLocalizer('en', 'latin').date(nowruz)).toBe('1 Farvardin 1405');
  });
  it('fills in placeholders with localized digits', () => {
    expect(createLocalizer('de', 'persian').text('day.week', { week: 12 })).toBe('KW ۱۲');
    const title = createLocalizer('en', 'persian').text('event.saved', { title: 'Plan 2027' });
    expect(title).toBe('“Plan 2027” was saved.');
  });
});

describe('tables', () => {
  it.each(LOCALES)('is complete for %s', (locale) => {
    for (const names of Object.values(MONTH_NAMES[locale])) expect(new Set(names).size).toBe(12);
    expect(new Set(WEEKDAY_NAMES[locale]).size).toBe(7);
    expect(new Set(SHORT_WEEKDAY_NAMES[locale]).size).toBe(7);
  });
  it('uses the same placeholders in every language', () => {
    const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const [key, text] of Object.entries(MESSAGES.en)) {
      for (const locale of LOCALES) {
        const translated = MESSAGES[locale][key as keyof typeof MESSAGES.en];
        expect(translated).not.toBe('');
        expect(placeholders(translated)).toEqual(placeholders(text));
      }
    }
  });
});

describe('input', () => {
  it.each([
    ['1405', 1405],
    [' ۱۴۰۵ ', 1405],
    ['١٤٠٥', 1405],
    ['14x', undefined],
    ['-3', undefined],
    ['1.5', undefined],
    ['', undefined],
  ])('reads %j', (text, value) => expect(parseInteger(text)).toBe(value));

  it('picks the first supported language', () => {
    expect(pickLocale(['fr-FR', 'de-AT', 'en'])).toBe('de');
    expect(pickLocale(['fa-IR'])).toBe('fa');
    expect(pickLocale(['ja'])).toBe('en');
  });
});
