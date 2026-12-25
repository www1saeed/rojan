import { civilDateAt } from '@rojan/calendar-core';
import { marchEquinox } from '@rojan/calendar-core/astronomy';
import { describe, expect, it } from 'vitest';
import announced from '../../../data/new-year/iran.json';
import { bundledData, createBundledEngine, newYearMoment } from '../src';

const engine = createBundledEngine();
const clock = (time: number) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tehran', timeStyle: 'medium' }).format(time);

describe('newYearMoment', () => {
  it('is what the official calendars announce', () => {
    expect(clock(newYearMoment(1405).time)).toBe('18:15:59');
    expect(clock(newYearMoment(1406).time)).toBe('23:54:43');
    expect(newYearMoment(1406).sourceId).toBe('official-calendar-1406');
  });

  it('is calculated to the minute for other years', () => {
    const { time, sourceId } = newYearMoment(1407);
    expect(sourceId).toBeUndefined();
    expect(clock(time)).toBe('05:47:00');
  });

  it('agrees with the calculation, and has a primary source', () => {
    for (const { year, moment, sourceId } of announced.newYears) {
      const calculated = (marchEquinox(year + 621) - 2_440_587.5) * 86_400_000;
      expect(Math.abs(Date.parse(moment) - calculated)).toBeLessThan(60_000);
      expect(bundledData.sources.find(({ id }) => id === sourceId)?.authority).toBe('primary');
    }
  });

  it('decides about 1 Farvardin by noon in Iran', () => {
    for (let year = 1390; year <= 1440; year += 1) {
      const local = new Date(newYearMoment(year).time + 3.5 * 3_600_000);
      const day = engine.toDayNumber(civilDateAt(local, 'UTC'));
      const first = engine.toDayNumber({ calendar: 'solar-hijri', year, month: 1, day: 1 });
      expect(first - day, String(year)).toBe(local.getUTCHours() < 12 ? 0 : 1);
    }
  });
});
