import { describe, expect, it } from 'vitest';
import { createCalendarEngine, SUPPORTED_SOLAR_YEARS, type CalendarKind } from '../src/index';
import { astronomicalNowruz, marchEquinox } from './equinox';

const engine = createCalendarEngine();
const JULIAN_DAY_OF_UNIX_EPOCH = 2440588;

describe('astronomical reference', () => {
  it('reproduces the worked example for the calculation of an equinox', () => {
    // March equinox 2025: 20 March, 09:01 UTC.
    const expected = Date.UTC(2025, 2, 20, 9, 1) / 86400000 + 2440587.5;
    expect(Math.abs(marchEquinox(2025) - expected) * 1440).toBeLessThan(3);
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
