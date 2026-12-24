import { describe, expect, it } from 'vitest';
import {
  CalendarDataError,
  createCalendarEngine,
  type CivilDate,
  type LunarMonthRecord,
} from '../src/index';

/*
 * The records in this file are SYNTHETIC. They exercise the precedence rules and make no statement
 * about real announcements.
 */
const tabular = createCalendarEngine();

function record(
  year: number,
  month: number,
  offset: number,
  length: 29 | 30,
  status: 'official' | 'provisional' = 'official',
): LunarMonthRecord {
  const day = tabular.toDayNumber({ calendar: 'lunar-hijri', year, month, day: 1 }) + offset;
  const { year: y, month: m, day: d } = tabular.fromDayNumber(day, 'gregorian');
  const start: CivilDate = { year: y, month: m, day: d };
  return { year, month, start, length, status, sourceId: 'synthetic' };
}

describe('policy "iran"', () => {
  it('labels every date without a record as calculated', () => {
    const date = tabular.convert(
      { calendar: 'gregorian', year: 2026, month: 12, day: 24 },
      'lunar-hijri',
    );
    expect(date.status).toBe('calculated');
    expect(date.sourceId).toBeUndefined();
  });

  it.each([-2, -1, 0, 1, 2])('gives a record precedence, offset %i days', (offset) => {
    const engine = createCalendarEngine({ lunarMonths: [record(1448, 5, offset, 30)] });
    const first = tabular.toDayNumber({ calendar: 'lunar-hijri', year: 1448, month: 5, day: 1 });
    expect(engine.fromDayNumber(first + offset, 'lunar-hijri')).toEqual({
      calendar: 'lunar-hijri',
      year: 1448,
      month: 5,
      day: 1,
      status: 'official',
      sourceId: 'synthetic',
    });
    expect(engine.monthLength('lunar-hijri', 1448, 5)).toBe(30);
    expect(engine.fromDayNumber(first + offset - 1, 'lunar-hijri').status).toBe('calculated');
    expect(engine.fromDayNumber(first + offset + 30, 'lunar-hijri').status).toBe('calculated');

    // No day is skipped or repeated at the seams, and the fallback is unchanged further away.
    for (let day = first - 1500; day < first + 1500; day += 1) {
      const today = engine.fromDayNumber(day, 'lunar-hijri');
      const next = engine.fromDayNumber(day + 1, 'lunar-hijri');
      expect(engine.toDayNumber(today)).toBe(day);
      expect(next.day === today.day + 1 || (next.day === 1 && today.day >= 29)).toBe(true);
    }
    expect(engine.fromDayNumber(first - 1500, 'lunar-hijri')).toEqual(
      tabular.fromDayNumber(first - 1500, 'lunar-hijri'),
    );
  });

  it('keeps provisional records apart from official ones', () => {
    const engine = createCalendarEngine({
      lunarMonths: [record(1448, 5, 0, 30, 'provisional')],
    });
    const day = tabular.toDayNumber({ calendar: 'lunar-hijri', year: 1448, month: 5, day: 9 });
    expect(engine.fromDayNumber(day, 'lunar-hijri').status).toBe('provisional');
  });

  it('rejects duplicate, contradictory and impossible records', () => {
    const create = (...lunarMonths: LunarMonthRecord[]) => createCalendarEngine({ lunarMonths });
    const a = record(1448, 5, 0, 30);
    expect(() => create(a, a)).toThrow(CalendarDataError);
    expect(() => create(a, record(1448, 6, 1, 29))).toThrow(CalendarDataError);
    expect(() => create(a, record(1448, 7, 5, 29))).toThrow(CalendarDataError);
  });
});
