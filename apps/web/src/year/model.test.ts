import { describe, expect, it } from 'vitest';
import { engine, eventCalendar } from '../calendar';
import { CALENDAR_YEARS } from '../pages/addresses';
import { solarYear, wantedYear } from './model';

const day = (year: number, month: number) =>
  engine.toDayNumber({ calendar: 'solar-hijri', year, month, day: 1 });

describe('the pages of the years', () => {
  it('exist for all years with official data', () => {
    const { firstYear, lastYear } = eventCalendar.supportedRange;
    expect([CALENDAR_YEARS[0], CALENDAR_YEARS.at(-1)]).toEqual([firstYear, lastYear]);
    expect(CALENDAR_YEARS).toHaveLength(lastYear - firstYear + 1);
  });

  it('offer the next year from winter on', () => {
    expect(wantedYear(day(1405, 9))).toBe(1405);
    expect(wantedYear(day(1405, 10))).toBe(1406);
    expect(wantedYear(day(1406, 12))).toBe(1406);
    expect(wantedYear(day(1420, 1))).toBe(1406);
  });

  it('count each day once', () => {
    const { first, last, leap, holidays, days, fridays } = solarYear(1406);
    expect(last - first + 1).toBe(365);
    expect(leap).toBe(false);
    expect(days).toBeLessThanOrEqual(holidays.length);
    expect(days).toBeGreaterThan(20);
    expect(fridays).toBeLessThan(days);
    expect(engine.fromDayNumber(first, 'gregorian')).toMatchObject({
      year: 2027,
      month: 3,
      day: 21,
    });
  });
});
