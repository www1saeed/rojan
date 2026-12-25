import type { DateStatus, DayNumber } from '@rojan/calendar-core';
import { moonElongation, newMoon, newMoonBefore } from '@rojan/calendar-core/astronomy';
import { engine } from '../../calendar';

const CALENDAR = 'lunar-hijri';
const TEHRAN = 3.5 / 24;

export type Phase =
  | 'new'
  | 'waxingCrescent'
  | 'firstQuarter'
  | 'waxingGibbous'
  | 'full'
  | 'waningGibbous'
  | 'lastQuarter'
  | 'waningCrescent';
const PRINCIPAL = ['new', 'firstQuarter', 'full', 'lastQuarter'] as const;
const BETWEEN = ['waxingCrescent', 'waxingGibbous', 'waningGibbous', 'waningCrescent'] as const;

/** The four main phases are moments; here they last about a day, as one speaks of them. */
export function phaseOf(elongation: number): Phase {
  const quarter = Math.round(elongation / 90);
  return Math.abs(elongation - 90 * quarter) < 6
    ? PRINCIPAL[quarter % 4]!
    : BETWEEN[Math.floor(elongation / 90) % 4]!;
}

/** Part of the disc that is lit, from 0 to 1. */
export const illuminated = (elongation: number): number =>
  (1 - Math.cos((elongation * Math.PI) / 180)) / 2;

/** The time from one new moon to the next that contains a day at noon in Tehran. */
export function lunationOf(day: DayNumber) {
  const now = day - TEHRAN;
  const { number, julianDate: start } = newMoonBefore(now);
  return { start, length: newMoon(number + 1) - start, age: now - start };
}

export { moonElongation };

/** Civil day and minute of the day in Tehran. */
export function inTehran(julianDate: number): { day: DayNumber; minute: number } {
  const minutes = Math.round((julianDate + TEHRAN + 0.5) * 1440);
  return { day: Math.floor(minutes / 1440), minute: minutes % 1440 };
}

export interface LunarMonth {
  readonly month: number;
  readonly start: DayNumber;
  readonly length: number;
  readonly status: DateStatus | undefined;
  readonly newMoon: number;
  /** From the new moon to the midnight with which the first day begins, in days. */
  readonly delay: number;
}

export function monthsOf(year: number): LunarMonth[] {
  return Array.from({ length: 12 }, (_, i) => {
    const month = i + 1;
    const start = engine.toDayNumber({ calendar: CALENDAR, year, month, day: 1 });
    // Half a month later, the last new moon is surely the one this month belongs to.
    const moon = newMoonBefore(start + 14).julianDate;
    return {
      month,
      start,
      length: engine.monthLength(CALENDAR, year, month),
      status: engine.fromDayNumber(start, CALENDAR).status,
      newMoon: moon,
      delay: start - 0.5 - TEHRAN - moon,
    };
  });
}

export interface Wandering {
  readonly year: number;
  readonly start: DayNumber;
  readonly length: number;
  /** Days since the beginning of the solar year, from 0. */
  readonly position: number;
}

/** Where a lunar month is within the solar year, for a row of lunar years. */
export function wandering(month: number, first: number, count: number): Wandering[] {
  return Array.from({ length: count }, (_, i) => {
    const year = first + i;
    const start = engine.toDayNumber({ calendar: CALENDAR, year, month, day: 1 });
    const solar = engine.fromDayNumber(start, 'solar-hijri');
    const newYear = engine.toDayNumber({ ...solar, month: 1, day: 1 });
    return {
      year,
      start,
      length: engine.monthLength(CALENDAR, year, month),
      position: start - newYear,
    };
  });
}
