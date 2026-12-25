import { describe, expect, it } from 'vitest';
import { engine } from '../../calendar';
import { cycleRemainder, newYear, sunOn, yearsAround } from './model';

const gregorian = (day: number) => {
  const { year, month, day: d } = engine.fromDayNumber(day, 'gregorian');
  return [year, month, d];
};

describe('chapter about the new year', () => {
  it('explains a new year after noon and one before', () => {
    // 20 March 2025, 12:31 in Tehran, so 1 Farvardin 1404 was the day after.
    const late = newYear(1404);
    expect(gregorian(late.equinox.day)).toEqual([2025, 3, 20]);
    expect(Math.abs(late.equinox.minute - (12 * 60 + 31))).toBeLessThanOrEqual(2);
    expect(gregorian(late.day)).toEqual([2025, 3, 21]);
    // 20 March 2024, 06:36.
    const early = newYear(1403);
    expect(Math.abs(early.equinox.minute - (6 * 60 + 36))).toBeLessThanOrEqual(2);
    expect(gregorian(early.day)).toEqual([2024, 3, 20]);
    expect([early.leap, late.leap]).toEqual([true, false]);
  });

  it('shows what the text claims for every year', () => {
    const { first, last } = engine.yearRange('solar-hijri');
    const uncertain = [];
    for (let year = first; year <= last; year += 1) {
      const { hours, leap, uncertain: close } = newYear(year);
      if (close) uncertain.push(year);
      else {
        expect(hours, `${year}`).toBeGreaterThan(0);
        expect(hours, `${year}`).toBeLessThan(24);
      }
      expect(leap, `${year}`).toBe(cycleRemainder(year) >= 25);
    }
    expect(uncertain).toContain(1309);
    expect(uncertain.length).toBeLessThan(6);
  });

  it('knows the length of the day in Tehran', () => {
    const on = (month: number, day: number) =>
      sunOn(engine.toDayNumber({ calendar: 'gregorian', year: 2026, month, day }));
    expect(on(6, 21).daylight / 60).toBeCloseTo(14.6, 0);
    expect(on(12, 21).daylight / 60).toBeCloseTo(9.7, 0);
    expect(on(1, 3).speed).toBeCloseTo(30.29, 1);
    expect(on(7, 6).speed).toBeCloseTo(29.29, 1);
  });

  it('keeps the years around within the range', () => {
    expect(yearsAround(1406, 33)).toHaveLength(33);
    expect(yearsAround(1200, 33)[0]).toBe(engine.yearRange('solar-hijri').first);
    expect(yearsAround(1500, 33).at(-1)).toBe(engine.yearRange('solar-hijri').last);
  });
});
