import { CALENDAR_KINDS } from '@rojan/calendar-core';
import { createLocalizer } from '@rojan/localization';
import { describe, expect, it } from 'vitest';
import { engine, FIRST_DAY, LAST_DAY } from './calendar';
import { daysOf, monthsOf, wholeYears } from './period';

const l10nFor = () => createLocalizer('en', 'latin');

describe('daysOf', () => {
  it('finds the days of a year and of a month', () => {
    const year = daysOf('gregorian', 2028);
    expect(year.last - year.first + 1).toBe(366);
    const month = daysOf('solar-hijri', 1406, 12);
    expect(month.last - month.first + 1).toBe(29);
  });
});

describe('monthsOf', () => {
  it('names what a period touches, as briefly as possible', () => {
    const { first, last } = daysOf('solar-hijri', 1406, 1);
    expect(monthsOf(l10nFor, 'gregorian', first, last)).toBe('March – April 2027');
    expect(monthsOf(l10nFor, 'solar-hijri', first, last)).toBe('Farvardin 1406');
    const year = daysOf('solar-hijri', 1406);
    expect(monthsOf(l10nFor, 'gregorian', year.first, year.last)).toBe('March 2027 – March 2028');
  });
});

describe('wholeYears', () => {
  it('has only years whose days exist in all calendars', () => {
    for (const calendar of CALENDAR_KINDS) {
      const years = wholeYears(calendar);
      for (const year of [years.first, years.last]) {
        const { first, last } = daysOf(calendar, year);
        expect(first).toBeGreaterThanOrEqual(FIRST_DAY);
        expect(last).toBeLessThanOrEqual(LAST_DAY);
        for (const kind of CALENDAR_KINDS) {
          for (let month = 1; month <= 12; month += 1) {
            engine.monthWeeks(calendar, year, month, 1);
            const days = daysOf(calendar, year, month);
            expect(monthsOf(l10nFor, kind, days.first, days.last)).not.toBe('');
          }
        }
      }
    }
  });
});
