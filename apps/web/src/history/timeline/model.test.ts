import { describe, expect, it } from 'vitest';
import { newYearDay } from '../../science/new-year/model';
import { animalOf, eras, placeOf, STATIONS } from './model';

/** Day number of a date in the Julian calendar. */
function julian(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  return (
    day + Math.floor((153 * (month + 12 * a - 3) + 2) / 5) + 365 * y + Math.floor(y / 4) - 32083
  );
}

describe('eras', () => {
  it('agree with the dates of Encyclopaedia Iranica', () => {
    // The Jalali era began on 15 March 1079 = 19 Farvardin 448 of Yazdegerd.
    expect(eras(458, julian(1079, 3, 15))).toMatchObject({
      gregorian: 1079,
      jalali: 1,
      yazdegerdi: 448,
      yazdegerdiDay: 19,
    });
    // 1 Farvardin 264 of Yazdegerd was 12 April 895.
    expect(eras(274, julian(895, 4, 12))).toMatchObject({ yazdegerdi: 264, yazdegerdiDay: 1 });
    expect(eras(1355, newYearDay(1355)).shahanshahi).toBe(2535);
  });

  it('name the animal of a year', () => {
    // 2026 is a year of the horse in China too, 2020 one of the mouse or rat.
    expect(animalOf(1405)).toBe('horse');
    expect(animalOf(1399)).toBe('mouse');
    expect(animalOf(1398)).toBe('pig');
  });
});

describe('stations', () => {
  it('are in order and on the line', () => {
    const years = STATIONS.map(({ year }) => year);
    expect(years).toEqual([...years].sort((a, b) => a - b));
    for (const year of years) {
      expect(placeOf(year)).toBeGreaterThan(0);
      expect(placeOf(year)).toBeLessThan(1);
    }
  });
});
