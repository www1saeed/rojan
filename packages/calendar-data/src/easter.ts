import type { CalendarEngine, DayNumber } from '@rojan/calendar-core';

/** Western churches use the Gregorian calendar, most Orthodox ones the Julian calendar. */
export type EasterKind = 'western' | 'orthodox';

/** Easter Sunday of a Gregorian year. */
export function easterSunday(engine: CalendarEngine, kind: EasterKind, year: number): DayNumber {
  const dayOfMarch = kind === 'western' ? westernDay(year) : orthodoxDay(year);
  return engine.toDayNumber({ calendar: 'gregorian', year, month: 3, day: 1 }) + dayOfMarch - 1;
}

/** Day counted from 1 March, so that 32 is 1 April. Anonymous Gregorian algorithm. */
function westernDay(year: number): number {
  const golden = year % 19;
  const century = Math.floor(year / 100);
  const correction = Math.floor((8 * century + 13) / 25);
  const epact = (19 * golden + century - Math.floor(century / 4) - correction + 15) % 30;
  const moon = epact - (epact === 29 || (epact === 28 && golden > 10) ? 1 : 0);
  const weekday = (year + Math.floor(year / 4) + moon + 2 - century + Math.floor(century / 4)) % 7;
  return 28 + moon - weekday;
}

/** Meeus' Julian algorithm, moved to the Gregorian calendar. */
function orthodoxDay(year: number): number {
  const moon = (19 * (year % 19) + 15) % 30;
  const weekday = (2 * (year % 4) + 4 * (year % 7) - moon + 34) % 7;
  const difference = Math.floor(year / 100) - Math.floor(year / 400) - 2;
  return 22 + moon + weekday + difference;
}
