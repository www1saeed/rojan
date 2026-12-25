import { describe, expect, it } from 'vitest';
import { drift, equinoxDate, positions, RULES, spread, yearLength, yearsPerDay } from './model';

describe('chapter about leap years', () => {
  it('compares the rules with the sky', () => {
    expect(yearLength(RULES.julian)).toBe(365.25);
    expect(yearLength(RULES.gregorian)).toBeCloseTo(365.2425, 6);
    expect(yearLength(RULES.persian)).toBeCloseTo(365.24242, 5);
    expect(yearsPerDay(RULES.julian)).toBeCloseTo(131, 0);
    expect(yearsPerDay({ leaps: 0, cycle: 1 })).toBeCloseTo(4.1, 1);
    expect(yearsPerDay(RULES.persian)).toBeGreaterThan(10_000);
  });

  it('knows how far each one has moved', () => {
    expect(drift(RULES.julian, 1000)).toBe(0);
    expect(drift(RULES.julian, 2000)).toBeCloseTo(-7.7, 0);
    for (const year of [1500, 2000, 2500, 3000]) {
      expect(Math.abs(drift(RULES.gregorian, year))).toBeLessThan(0.6);
      expect(Math.abs(drift(RULES.persian, year))).toBeLessThan(0.6);
    }
  });

  it('dates the equinox in both western calendars', () => {
    // Ten days were left out in 1582, and the difference has grown to 13 days since.
    expect(equinoxDate(1583, 'gregorian').day - equinoxDate(1583, 'julian').day).toBe(10);
    expect(equinoxDate(1583, 'julian')).toMatchObject({ month: 3, day: 11 });
    expect(equinoxDate(2024, 'gregorian')).toMatchObject({ month: 3, day: 20 });
    expect(equinoxDate(2024, 'julian')).toMatchObject({ month: 3, day: 7 });
    expect(equinoxDate(3000, 'julian').month).toBe(2);
  });

  it('stays within a day only in the Persian calendar', () => {
    const all = positions();
    expect(spread(all.map(({ persian }) => persian))).toBeLessThanOrEqual(24 * 60);
    expect(spread(all.map(({ gregorian }) => gregorian))).toBeGreaterThan(48 * 60);
    for (const { gregorian } of all) {
      expect(gregorian).toBeGreaterThan(0);
      expect(gregorian).toBeLessThan(3.5);
    }
  });
});
