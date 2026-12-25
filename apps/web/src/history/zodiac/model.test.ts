import { describe, expect, it } from 'vitest';
import { engine } from '../../calendar';
import { newYearDay } from '../../science/new-year/model';
import { constellationAt, dayOf, passage, signAt, sunOn } from './model';

const gregorian = (day: number) => {
  const { year, month, day: d } = engine.fromDayNumber(day, 'gregorian');
  return [year, month, d];
};

describe('constellations', () => {
  it('agree with the published dates of 2018', () => {
    // EarthSky, after Guy Ottewell's Astronomical Calendar; the last ones are in the solar year 1396.
    const dates = {
      ari: [4, 19],
      tau: [5, 14],
      gem: [6, 21],
      cnc: [7, 21],
      leo: [8, 10],
      vir: [9, 17],
      lib: [10, 31],
      sco: [11, 23],
      oph: [11, 30],
      sgr: [12, 18],
    };
    const found = passage(1397);
    for (const [id, [month, day]] of Object.entries(dates)) {
      const expected = engine.toDayNumber({
        calendar: 'gregorian',
        year: 2018,
        month: month!,
        day: day!,
      });
      const entry = found.find((item) => item.id === id)!;
      expect(Math.abs(entry.day - expected), id).toBeLessThanOrEqual(1);
    }
  });

  it('cover the whole year', () => {
    const days = (year: number) => passage(year).reduce((sum, { length }) => sum + length, 0);
    const lengths = [1403, 1404, 1405, 1406].map(days);
    // Four times around the sky take 1461 days.
    expect(lengths.reduce((sum, length) => sum + length, 0)).toBe(1461);
    expect([...new Set(lengths)].sort()).toEqual([365, 366]);
  });

  it('move against the equinox', () => {
    // The equinox left Taurus about 1865 BCE, Aries about 68 BCE and leaves Pisces about 2597.
    const at = (year: number) => constellationAt(0, year);
    expect([at(-1890), at(-1840)]).toEqual(['tau', 'ari']);
    expect([at(-90), at(-40)]).toEqual(['ari', 'psc']);
    expect([at(2026), at(2570), at(2620)]).toEqual(['psc', 'psc', 'aqr']);
  });
});

describe('signs', () => {
  it('begin with the months, within two days', () => {
    for (let month = 1; month <= 12; month += 1) {
      const start = engine.toDayNumber({ calendar: 'solar-hijri', year: 1405, month, day: 1 });
      expect(Math.abs(dayOf((month - 1) * 30, 1405) - start), String(month)).toBeLessThanOrEqual(2);
    }
  });

  it('begin with the seasons', () => {
    // On 20 March at 18:16 in Iran, so after noon: Nowruz is the day after.
    expect(gregorian(dayOf(0, 1405))).toEqual([2026, 3, 20]);
    expect(gregorian(dayOf(90, 1405))).toEqual([2026, 6, 21]);
    expect(gregorian(dayOf(270, 1405))).toEqual([2026, 12, 22]);
    expect(signAt(sunOn(newYearDay(1405) + 1))).toBe('ari');
  });
});
