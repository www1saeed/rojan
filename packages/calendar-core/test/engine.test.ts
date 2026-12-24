import { describe, expect, it } from 'vitest';
import {
  civilDateAt,
  createCalendarEngine,
  InvalidDateError,
  UnsupportedDateError,
  type CalendarDate,
  type CalendarKind,
} from '../src/index';

const engine = createCalendarEngine();
const date = (calendar: CalendarKind, year: number, month: number, day: number): CalendarDate => ({
  calendar,
  year,
  month,
  day,
});
const g = (year: number, month: number, day: number) => date('gregorian', year, month, day);
const s = (year: number, month: number, day: number) => date('solar-hijri', year, month, day);
const l = (year: number, month: number, day: number) => date('lunar-hijri', year, month, day);

describe('day numbers and weekdays', () => {
  it('uses Julian Day Numbers', () => {
    expect(engine.toDayNumber(g(2000, 1, 1))).toBe(2451545);
    expect(engine.toDayNumber(g(1970, 1, 1))).toBe(2440588);
  });
  it('knows the weekday', () => {
    expect(engine.weekday(engine.toDayNumber(g(2000, 1, 1)))).toBe(6);
    expect(engine.weekday(engine.toDayNumber(g(2026, 12, 24)))).toBe(4);
  });
});

describe('conversion around the new year', () => {
  it.each([
    [g(2024, 3, 20), s(1403, 1, 1)],
    [g(2025, 3, 20), s(1403, 12, 30)],
    [g(2025, 3, 21), s(1404, 1, 1)],
    [g(2026, 3, 20), s(1404, 12, 29)],
    [g(2026, 3, 21), s(1405, 1, 1)],
    [g(2026, 12, 31), s(1405, 10, 10)],
    [g(2027, 1, 1), s(1405, 10, 11)],
    [g(1979, 2, 11), s(1357, 11, 22)],
  ])('%o is %o', (gregorian, solar) => {
    expect(engine.convert(gregorian, 'solar-hijri')).toEqual(solar);
    expect(engine.convert(solar, 'gregorian')).toEqual(gregorian);
  });
});

describe('validation', () => {
  it.each([
    [s(1403, 12, 30), true],
    [s(1404, 12, 30), false],
    [s(1405, 7, 31), false],
    [g(2024, 2, 29), true],
    [g(2100, 2, 29), false],
    [g(2026, 13, 1), false],
    [g(2026, 1, 0), false],
    [g(2026, 1.5, 1), false],
    [g(2026, 1, Number.NaN), false],
    [l(1447, 12, 31), false],
    [g(1500, 1, 1), false],
  ])('%o valid: %s', (value, valid) => expect(engine.isValid(value)).toBe(valid));

  it('distinguishes non-existent from unsupported dates', () => {
    expect(() => engine.toDayNumber(s(1404, 12, 30))).toThrow(InvalidDateError);
    expect(() => engine.toDayNumber(g(1500, 1, 1))).toThrow(UnsupportedDateError);
    expect(() => engine.fromDayNumber(engine.range.last + 1, 'gregorian')).toThrow(
      UnsupportedDateError,
    );
  });
});

describe('leap years', () => {
  it.each<[CalendarKind, number, boolean]>([
    ['solar-hijri', 1399, true],
    ['solar-hijri', 1403, true],
    ['solar-hijri', 1404, false],
    ['solar-hijri', 1408, true],
    ['gregorian', 1900, false],
    ['gregorian', 2000, true],
    ['lunar-hijri', 1447, true],
    ['lunar-hijri', 1448, false],
  ])('%s %i: %s', (calendar, year, leap) => expect(engine.isLeapYear(calendar, year)).toBe(leap));
});

describe('arithmetic', () => {
  it('adds and subtracts days across a year', () => {
    expect(engine.addDays(s(1404, 12, 29), 1)).toEqual(s(1405, 1, 1));
    expect(engine.addDays(s(1405, 1, 1), -1)).toEqual(s(1404, 12, 29));
  });
  it('moves to the last day when the target month is shorter', () => {
    expect(engine.addMonths(s(1405, 6, 31), 1)).toEqual(s(1405, 7, 30));
    expect(engine.addMonths(s(1403, 12, 30), 12)).toEqual(s(1404, 12, 29));
    expect(engine.addMonths(g(2024, 2, 29), -12)).toEqual(g(2023, 2, 28));
    expect(engine.addMonths(g(2026, 1, 15), -1)).toEqual(g(2025, 12, 15));
  });
  it('compares across calendars', () => {
    expect(engine.compare(s(1405, 1, 1), g(2026, 3, 21))).toBe(0);
    expect(engine.compare(s(1405, 1, 1), g(2026, 3, 22))).toBeLessThan(0);
  });
});

describe('weeks', () => {
  it('covers each day of a month once, in full weeks', () => {
    for (const calendar of ['solar-hijri', 'gregorian', 'lunar-hijri'] as const) {
      const { first, last } = engine.yearRange(calendar);
      for (const year of [first, 1405, 1448, 2026, last]) {
        if (year < first || year > last) continue;
        for (let month = 1; month <= 12; month += 1) {
          for (const weekStart of [0, 1, 6] as const) {
            const weeks = engine.monthWeeks(calendar, year, month, weekStart);
            const days = weeks.flat();
            const inMonth = days
              .map((day) => engine.fromDayNumber(day, calendar))
              .filter((d) => d.year === year && d.month === month);
            expect(weeks.every((w) => w.length === 7 && engine.weekday(w[0]!) === weekStart)).toBe(
              true,
            );
            expect(inMonth).toHaveLength(engine.monthLength(calendar, year, month));
          }
        }
      }
    }
  });
  it.each([
    [g(2024, 12, 30), 2025, 1],
    [g(2026, 12, 31), 2026, 53],
    [g(2027, 1, 1), 2026, 53],
    [g(2027, 1, 4), 2027, 1],
  ])('ISO week of %o', (value, year, week) => {
    expect(engine.isoWeek(engine.toDayNumber(value))).toEqual({ year, week });
  });
});

describe('civilDateAt', () => {
  it('depends on the time zone, not on UTC', () => {
    const instant = new Date('2026-03-20T21:00:00Z');
    expect(civilDateAt(instant, 'UTC')).toEqual(g(2026, 3, 20));
    expect(civilDateAt(instant, 'Asia/Tehran')).toEqual(g(2026, 3, 21));
    expect(civilDateAt(instant, 'America/Los_Angeles')).toEqual(g(2026, 3, 20));
  });
});
