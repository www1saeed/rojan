import { describe, expect, it } from 'vitest';
import { createCalendarEngine, SUPPORTED_SOLAR_YEARS, type CalendarKind } from '../src/index';
import {
  astronomicalNowruz,
  marchEquinox,
  moonElongation,
  newMoon,
  newMoonBefore,
  sunAt,
  sunOver,
} from '../src/astronomy';

const engine = createCalendarEngine();
const JULIAN_DAY_OF_UNIX_EPOCH = 2440588;

describe('astronomical reference', () => {
  it('reproduces the worked example for the calculation of an equinox', () => {
    // March equinox 2025: 20 March, 09:01 UTC.
    const expected = Date.UTC(2025, 2, 20, 9, 1) / 86400000 + 2440587.5;
    expect(Math.abs(marchEquinox(2025) - expected) * 1440).toBeLessThan(3);
  });

  it('puts the sun at the equinox at longitude 0, and knows the ends of the orbit', () => {
    for (const year of [1822, 1950, 2026, 2100]) {
      const { longitude, declination } = sunAt(marchEquinox(year));
      expect(Math.abs(((longitude + 180) % 360) - 180), `${year}`).toBeLessThan(0.02);
      expect(Math.abs(declination)).toBeLessThan(0.01);
    }
    const at = (month: number, day: number) =>
      sunAt(Date.UTC(2026, month - 1, day, 12) / 86400000 + 2440587.5);
    // Closest to the sun in early January, farthest in early July.
    expect(at(1, 3).distance).toBeCloseTo(0.9833, 3);
    expect(at(7, 6).distance).toBeCloseTo(1.0166, 3);
    expect(at(6, 21).declination).toBeCloseTo(23.44, 1);
  });

  it('agrees with published times of sunrise, noon and sunset', () => {
    // US Naval Observatory: latitude, longitude, zone, date, rise, upper transit and set.
    for (const [latitude, longitude, zone, date, ...times] of [
      [35.7, 51.4, 3.5, '2026-06-21', '04:49', '12:06', '19:24'],
      [35.7, 51.4, 3.5, '2026-12-21', '07:10', '12:02', '16:55'],
      [52.52, 13.4, 1, '2026-03-20', '06:09', '12:14', '18:19'],
      [-34.6, -58.38, -3, '2026-06-21', '08:00', '12:55', '17:50'],
    ] as const) {
      const [rise, noon, set] = times.map((time) =>
        sunOver(
          latitude,
          longitude,
          Date.parse(`${date}T${time}:00Z`) / 86400000 + 2440587.5 - zone / 24,
        ),
      );
      // The upper edge is on the horizon: 16 minutes of arc, and 34 more for the air.
      expect(Math.abs(rise!.altitude + 0.833), date).toBeLessThan(0.2);
      expect(Math.abs(set!.altitude + 0.833), date).toBeLessThan(0.2);
      expect(Math.abs(noon!.hourAngle), date).toBeLessThan(0.3);
    }
  });

  it('agrees with published phases of the moon', () => {
    // US Naval Observatory, Astronomical Applications Department, universal time.
    const published = [
      '1950-01-18 07:59 1950-05-17 00:54 1950-09-12 03:29 1950-12-09 09:29',
      '2000-01-06 18:14 2000-07-01 19:20 2000-07-31 02:25 2000-12-25 17:22',
      '2026-01-18 19:52 2026-02-17 12:01 2026-06-15 02:54 2026-09-11 03:27 2026-12-09 00:52',
      '2060-01-03 16:40 2060-06-28 02:58 2060-12-22 22:40',
    ].flatMap((line) => line.match(/\S+ \S+/g)!);
    const julian = (time: string) =>
      Date.parse(`${time.replace(' ', 'T')}Z`) / 86400000 + 2440587.5;
    for (const time of published) {
      const { julianDate } = newMoonBefore(julian(time) + 1);
      expect(Math.abs(julianDate - julian(time)) * 1440, time).toBeLessThan(3);
      expect(Math.abs(((moonElongation(julianDate) + 180) % 360) - 180), time).toBeLessThan(0.2);
    }
    // First quarter, full moon and last quarter in January and February 2026.
    expect(moonElongation(julian('2026-01-26 04:47'))).toBeCloseTo(90, 0);
    expect(moonElongation(julian('2026-02-01 22:09'))).toBeCloseTo(180, 0);
    expect(moonElongation(julian('2026-02-09 12:43'))).toBeCloseTo(270, 0);
    expect(newMoonBefore(newMoon(300)).number).toBe(300);
  });

  it('agrees with the new year of every supported solar-hijri year', () => {
    const mismatches: unknown[] = [];
    for (let year = SUPPORTED_SOLAR_YEARS.first; year <= SUPPORTED_SOLAR_YEARS.last; year += 1) {
      const actual = engine.toDayNumber({ calendar: 'solar-hijri', year, month: 1, day: 1 });
      const { day, margin } = astronomicalNowruz(year + 621);
      if (actual !== day) mismatches.push({ year, actual, day, margin });
    }
    expect(mismatches).toEqual([]);
  });
});

describe('Unicode ICU reference', () => {
  const icu = (calendar: string): Intl.DateTimeFormat =>
    new Intl.DateTimeFormat(`en-u-nu-latn-ca-${calendar}`, {
      timeZone: 'UTC',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    });

  it.each<[CalendarKind, string]>([
    ['gregorian', 'gregory'],
    ['solar-hijri', 'persian'],
    // The same tabular variant as our fallback. This checks the arithmetic, not official dates.
    ['lunar-hijri', 'islamic-civil'],
  ])(
    'agrees for every supported day: %s',
    (calendar, name) => {
      const format = icu(name);
      const mismatches: string[] = [];
      for (let day = engine.range.first; day <= engine.range.last; day += 1) {
        const parts = format.formatToParts((day - JULIAN_DAY_OF_UNIX_EPOCH) * 86400000);
        const part = (type: string) => Number(parts.find((p) => p.type === type)?.value);
        const date = engine.fromDayNumber(day, calendar);
        const roundTrip = engine.toDayNumber(date);
        if (
          date.year !== part('year') ||
          date.month !== part('month') ||
          date.day !== part('day') ||
          roundTrip !== day
        ) {
          mismatches.push(`${day}: ${JSON.stringify(date)}`);
        }
      }
      expect(mismatches.slice(0, 5)).toEqual([]);
    },
    60_000,
  );
});
