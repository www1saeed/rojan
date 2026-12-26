import type { CalendarKind } from '@rojan/calendar-core';
import { describe, expect, it } from 'vitest';
import { engine } from '../calendar';
import { addMonths, periodBetween, shifted } from './model';

const on = (calendar: CalendarKind, year: number, month: number, day: number) =>
  engine.toDayNumber({ calendar, year, month, day });
const greg = (year: number, month: number, day: number) => on('gregorian', year, month, day);

describe('periods', () => {
  it.each([
    ['the same day', greg(2026, 5, 5), greg(2026, 5, 5), [0, 0, 0]],
    ['the day before a birthday', greg(1990, 5, 5), greg(2026, 5, 4), [35, 11, 29]],
    ['a birthday', greg(1990, 5, 5), greg(2026, 5, 5), [36, 0, 0]],
    ['over a short month', greg(2026, 1, 31), greg(2026, 3, 1), [0, 1, 1]],
    ['a leap day', greg(2000, 2, 29), greg(2026, 2, 28), [26, 0, 0]],
  ])('counts: %s', (_, first, last, [years, months, days]) => {
    expect(periodBetween(first, last, 'gregorian')).toEqual({ years, months, days });
  });

  it('counts in the months of each calendar', () => {
    const birth = on('solar-hijri', 1370, 1, 1);
    const day = on('solar-hijri', 1405, 7, 1);
    expect(periodBetween(birth, day, 'solar-hijri')).toEqual({ years: 35, months: 6, days: 0 });
    expect(periodBetween(birth, day, 'lunar-hijri').years).toBe(36);
  });

  it('is consistent: the period added to the first day gives the last one', () => {
    for (const calendar of ['gregorian', 'solar-hijri', 'lunar-hijri'] as const) {
      const first = greg(1996, 2, 29);
      for (let last = first; last < first + 1500; last += 1) {
        const { years, months, days } = periodBetween(first, last, calendar);
        expect(addMonths(first, years * 12 + months, calendar) + days).toBe(last);
        expect(days).toBeGreaterThanOrEqual(0);
        expect(days).toBeLessThan(31);
      }
    }
  });
});

describe('moving a date', () => {
  it('uses the last day of a month that is too short', () => {
    expect(shifted(greg(2026, 1, 31), 1, 'months', 'gregorian')).toBe(greg(2026, 2, 28));
    expect(shifted(greg(2026, 3, 31), -1, 'months', 'gregorian')).toBe(greg(2026, 2, 28));
    const leap = on('solar-hijri', 1403, 12, 30);
    expect(shifted(leap, 1, 'years', 'solar-hijri')).toBe(on('solar-hijri', 1404, 12, 29));
  });

  it('counts days and weeks', () => {
    expect(shifted(greg(2026, 12, 26), 100, 'days', 'gregorian')).toBe(greg(2027, 4, 5));
    expect(shifted(greg(2026, 12, 26), -2, 'weeks', 'gregorian')).toBe(greg(2026, 12, 12));
  });

  it('stops where the calendars stop', () => {
    expect(shifted(greg(2026, 1, 1), 9_999_999, 'days', 'gregorian')).toBeUndefined();
    expect(shifted(greg(2026, 1, 1), -9_999_999, 'years', 'gregorian')).toBeUndefined();
  });
});
