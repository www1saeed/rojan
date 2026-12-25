import { prayerAngles, prayerTimes } from '@rojan/prayer-times';
import { describe, expect, it } from 'vitest';
import { engine } from '../../calendar';
import {
  altitudeOf,
  compare,
  dawnBy,
  depths,
  EXAMPLES,
  shadowOf,
  startOfDay,
  sunDay,
  TEHRAN,
} from './model';

const day = (year: number, month: number, d: number) =>
  engine.toDayNumber({ calendar: 'gregorian', year, month, day: d });
const berlin = EXAMPLES.find(({ names }) => names?.en === 'Berlin')!;
const tromso = EXAMPLES.at(-1)!;

describe('chapter about the sun', () => {
  it('knows when a day begins at a place', () => {
    expect(startOfDay(day(2026, 6, 21), 'Europe/Berlin')).toBe(Date.UTC(2026, 5, 20, 22));
    expect(startOfDay(day(2026, 12, 21), 'Europe/Berlin')).toBe(Date.UTC(2026, 11, 20, 23));
    expect(startOfDay(day(2026, 12, 21), 'Asia/Tehran')).toBe(Date.UTC(2026, 11, 20, 20, 30));
    expect(startOfDay(day(2026, 12, 21), 'Pacific/Kiritimati')).toBe(Date.UTC(2026, 11, 20, 10));
  });

  it('draws the sun where the times of the app say it is', () => {
    for (const place of [TEHRAN, berlin]) {
      for (const date of [day(2026, 3, 21), day(2026, 9, 1), day(2026, 12, 21)]) {
        const sun = sunDay(date, place);
        const times = prayerTimes(
          engine.fromDayNumber(date, 'gregorian'),
          place,
          'tehran',
          'middle',
        );
        const altitude = (name: string) =>
          altitudeOf(
            sun.start,
            (times.find((time) => time.name === name)!.at - sun.start) / 60_000,
            place,
          );
        const { fajr, maghrib } = prayerAngles('tehran');
        expect(Math.abs(altitude('fajr') + fajr)).toBeLessThan(0.3);
        expect(Math.abs(altitude('sunrise') + 0.833)).toBeLessThan(0.3);
        expect(Math.abs(altitude('sunset') + 0.833)).toBeLessThan(0.3);
        expect(Math.abs(altitude('maghrib') + maghrib!)).toBeLessThan(0.3);
        expect(sun.highest - altitude('dhuhr')).toBeLessThan(0.1);
        // The calculation by hand leads to the same dawn.
        const { minute } = dawnBy(date, place, sun.noon, fajr);
        const expected = (times[0]!.at - sun.start) / 60_000;
        expect(Math.abs(minute! - expected)).toBeLessThanOrEqual(2);
      }
    }
  });

  it('measures the afternoon with a shadow', () => {
    const date = day(2026, 10, 1);
    const sun = sunDay(date, TEHRAN);
    const asr = prayerTimes(
      engine.fromDayNumber(date, 'gregorian'),
      TEHRAN,
      'muslim-world-league',
      'middle',
    ).find(({ name }) => name === 'asr')!;
    const shadow = shadowOf(altitudeOf(sun.start, (asr.at - sun.start) / 60_000, TEHRAN))!;
    expect(shadow - shadowOf(sun.highest)!).toBeCloseTo(1, 1);
    expect(shadowOf(-1)).toBeUndefined();
  });

  it('compares all methods, and has nothing to compare where the sun does not set', () => {
    const rows = compare(day(2026, 12, 21), TEHRAN, 'middle');
    expect(rows).toHaveLength(8);
    const by = (method: string) => rows.find((row) => row.method === method)!;
    expect(by('jafari').morning).toBeLessThan(by('tehran').morning);
    expect(by('umm-al-qura').evening).toBe(90);
    expect(by('tehran').eveningName).toBe('maghrib');
    expect(compare(day(2026, 6, 21), tromso, 'middle')).toEqual([]);
  });

  it('knows how deep the sun goes', () => {
    const [june] = depths(day(2026, 6, 21), 1, 52.52);
    expect(june).toBeCloseTo(-14, 0);
    const [arctic] = depths(day(2026, 6, 21), 1, 70);
    expect(arctic).toBeGreaterThan(0);
    const [december] = depths(day(2026, 12, 21), 1, 52.52);
    expect(december).toBeCloseTo(-61, 0);
    expect(dawnBy(day(2026, 6, 21), berlin, 787, 18).minute).toBeUndefined();
  });
});
