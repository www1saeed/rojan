import { describe, expect, it } from 'vitest';
import { engine } from '../../calendar';
import {
  illuminated,
  inTehran,
  lunationOf,
  monthsOf,
  moonElongation,
  phaseOf,
  wandering,
} from './model';

const day = (year: number, month: number, d: number) =>
  engine.toDayNumber({ calendar: 'gregorian', year, month, day: d });

describe('chapter about the moon', () => {
  it('names the phases', () => {
    expect([0, 5, 45, 90, 135, 180, 225, 270, 315, 359].map(phaseOf)).toEqual([
      'new',
      'new',
      'waxingCrescent',
      'firstQuarter',
      'waxingGibbous',
      'full',
      'waningGibbous',
      'lastQuarter',
      'waningCrescent',
      'new',
    ]);
    expect(illuminated(0)).toBe(0);
    expect(illuminated(90)).toBeCloseTo(0.5);
    expect(illuminated(180)).toBe(1);
  });

  it('finds the new moon before a day', () => {
    // 9 December 2026, 00:52 in universal time.
    const { start, length, age } = lunationOf(day(2026, 12, 24));
    const { day: found, minute } = inTehran(start);
    expect(found).toBe(day(2026, 12, 9));
    expect(Math.abs(minute - (4 * 60 + 22))).toBeLessThan(4);
    expect(age).toBeCloseTo(15.3, 1);
    expect(length).toBeGreaterThan(29.2);
    expect(length).toBeLessThan(29.9);
    expect(phaseOf(moonElongation(start + age))).toBe('full');
  });

  it('puts every announced month one to three days after its new moon', () => {
    const months = [1447, 1448].flatMap(monthsOf);
    const official = months.filter(({ status }) => status === 'official');
    expect(official.length).toBeGreaterThan(10);
    for (const { delay } of official) {
      expect(delay).toBeGreaterThan(0.5);
      expect(delay).toBeLessThan(3);
    }
    for (const { length } of months) expect([29, 30]).toContain(length);
  });

  it('shows a month that wanders once through the solar year', () => {
    const row = wandering(9, 1448, 34);
    row.slice(1).forEach(({ position }, i) => {
      const step = (row[i]!.position - position + 365) % 365;
      expect(step).toBeGreaterThanOrEqual(9);
      expect(step).toBeLessThanOrEqual(12);
    });
    expect(Math.abs(row[33]!.position - row[0]!.position)).toBeLessThan(12);
  });
});
