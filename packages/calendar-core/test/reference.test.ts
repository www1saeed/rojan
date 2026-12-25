import { describe, expect, it } from 'vitest';
import { createCalendarEngine, SUPPORTED_SOLAR_YEARS, type CalendarKind } from '../src/index';
import { astronomicalNowruz, marchEquinox, sunAt } from '../src/astronomy';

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
