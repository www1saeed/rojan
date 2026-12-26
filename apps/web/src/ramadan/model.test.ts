import type { Place } from '@rojan/prayer-times';
import { describe, expect, it } from 'vitest';
import { engine } from '../calendar';
import { fastingDays, isRamadan, nextMeal, ramadanAt, ramadanOf } from './model';

const day = (year: number, month: number, date: number) =>
  engine.toDayNumber({ calendar: 'gregorian', year, month, day: date });
const TEHRAN: Place = { latitude: 35.6892, longitude: 51.389, zone: 'Asia/Tehran' };
const options = { place: TEHRAN, method: 'tehran', rule: 'middle', imsak: 0 } as const;

describe('Ramadan', () => {
  it('is the one that is on, or else the next one', () => {
    // By the official calendar of 1405, the month begins on 8 February 2027.
    const ramadan = ramadanOf(1448);
    expect(ramadan.first).toBe(day(2027, 2, 8));
    expect(ramadanAt(day(2026, 12, 26)).year).toBe(1448);
    expect(ramadanAt(ramadan.first + ramadan.length - 1).year).toBe(1448);
    expect(ramadanAt(ramadan.first + ramadan.length).year).toBe(1449);
    expect(isRamadan(ramadan.first)).toBe(true);
    expect(isRamadan(ramadan.first - 1)).toBe(false);
  });

  it('has a beginning and an end of the fast on every day, and three nights of Qadr', () => {
    const ramadan = ramadanOf(1448);
    const days = fastingDays(ramadan, options);
    expect(days).toHaveLength(ramadan.length);
    for (const { sahar, iftar } of days) {
      const hours = (iftar! - sahar!) / 3_600_000;
      expect(hours).toBeGreaterThan(12);
      expect(hours).toBeLessThan(15);
    }
    expect(days.filter(({ qadr }) => qadr)).toHaveLength(3);
    const early = fastingDays(ramadan, { ...options, imsak: 10 });
    expect(days[0]!.sahar! - early[0]!.sahar!).toBe(600_000);
    expect(early[0]!.iftar).toBe(days[0]!.iftar);
  });

  it('tells which meal comes next', () => {
    const days = fastingDays(ramadanOf(1448), options);
    const [first, second] = days;
    expect(nextMeal(days, first!.sahar! - 1)).toEqual({ kind: 'sahar', at: first!.sahar });
    expect(nextMeal(days, first!.sahar!)).toEqual({ kind: 'iftar', at: first!.iftar });
    expect(nextMeal(days, first!.iftar!)).toEqual({ kind: 'sahar', at: second!.sahar });
    expect(nextMeal(days, days.at(-1)!.iftar!)).toBeUndefined();
  });

  it('leaves out times where the sun does not set', () => {
    // Longyearbyen in the summer of 2048, when Ramadan is in June
    const ramadan = ramadanAt(day(2048, 5, 1));
    const place: Place = { latitude: 78.22, longitude: 15.65, zone: 'Arctic/Longyearbyen' };
    const days = fastingDays(ramadan, { ...options, place });
    expect(days.some(({ sahar }) => sahar === undefined)).toBe(true);
    expect(nextMeal(days, 0)?.kind ?? 'none').toBeTypeOf('string');
  });
});
