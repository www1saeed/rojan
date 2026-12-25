import { CALENDAR_KINDS } from '@rojan/calendar-core';
import { describe, expect, it } from 'vitest';
import { engine, FIRST_DAY, LAST_DAY } from '../../calendar';
import { monthsBetween, partsOf, wayBack } from './model';

describe('chapter about converting a date', () => {
  it('shows a sum that leads to the day number of the engine', () => {
    for (let day = FIRST_DAY; day <= LAST_DAY; day += 13) {
      for (const calendar of CALENDAR_KINDS) {
        const date = engine.fromDayNumber(day, calendar);
        const sum = partsOf(date).reduce((total, { value }) => total + value, 0);
        expect(sum, `${calendar} ${day}`).toBe(day);
      }
    }
  });

  it('shows a way back that leads to the same date', () => {
    for (let day = FIRST_DAY; day <= LAST_DAY; day += 17) {
      for (const calendar of CALENDAR_KINDS) {
        const { date, start, dayOfYear, before } = wayBack(day, calendar);
        expect(start + dayOfYear - 1).toBe(day);
        expect(dayOfYear - before).toBe(date.day);
      }
    }
  });

  it('lists months without a gap', () => {
    for (const calendar of CALENDAR_KINDS) {
      const from = engine.toDayNumber({ calendar: 'gregorian', year: 2026, month: 12, day: 24 });
      const months = monthsBetween(from - 50, from + 50, calendar);
      expect(months[0]!.start).toBeLessThanOrEqual(from - 50);
      months.slice(1).forEach((month, i) => {
        expect(month.start).toBe(months[i]!.start + months[i]!.length);
      });
      const end = months.at(-1)!;
      expect(end.start + end.length).toBeGreaterThan(from + 50);
    }
  });
});
