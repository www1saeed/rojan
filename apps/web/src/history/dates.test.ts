import { describe, expect, it } from 'vitest';
import { engine } from '../calendar';
import { gregorianDate, historicalDate, julianDate } from './dates';

describe('dates of history', () => {
  it('change the calendar in October 1582', () => {
    expect(historicalDate(2_299_160)).toMatchObject({ year: 1582, month: 10, day: 4 });
    expect(historicalDate(2_299_161)).toMatchObject({ year: 1582, month: 10, day: 15 });
    expect(julianDate(1_948_440)).toMatchObject({ year: 622, month: 7, day: 16 });
    expect(gregorianDate(584_283)).toMatchObject({ year: -3113, month: 8, day: 11 });
  });

  it('agree with the calendar of JavaScript and with the engine', () => {
    const unix = engine.toDayNumber({ calendar: 'gregorian', year: 1970, month: 1, day: 1 });
    for (let day = 0; day < 3_000_000; day += 97) {
      const date = new Date((day - unix) * 86_400_000);
      expect(gregorianDate(day)).toEqual({
        calendar: 'gregorian',
        year: date.getUTCFullYear(),
        month: date.getUTCMonth() + 1,
        day: date.getUTCDate(),
      });
    }
    expect(gregorianDate(unix)).toEqual(engine.fromDayNumber(unix, 'gregorian'));
  });
});
