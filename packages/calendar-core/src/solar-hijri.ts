import { mod } from './math';
import type { CivilDate, DayNumber } from './types';

/*
 * Officially, 1 Farvardin is the day whose noon in Tehran follows the March equinox. The 33-year
 * cycle below reproduces that rule only for a limited span of years; the reference tests compare it
 * with an astronomical calculation for every year the engine supports.
 */

/** Day number of the day before 1 Farvardin of year 1. */
const EPOCH = 1948320;

export const isSolarHijriLeapYear = (year: number): boolean => mod(8 * year + 21, 33) >= 25;

export function solarHijriMonthLength(year: number, month: number): number {
  if (month <= 6) return 31;
  if (month <= 11) return 30;
  return isSolarHijriLeapYear(year) ? 30 : 29;
}

const yearStart = (year: number): DayNumber =>
  EPOCH + 365 * (year - 1) + Math.floor((8 * year + 21) / 33);

export function solarHijriToDayNumber({ year, month, day }: CivilDate): DayNumber {
  const daysBeforeMonth = month <= 7 ? 31 * (month - 1) : 30 * (month - 1) + 6;
  return yearStart(year) + daysBeforeMonth + day - 1;
}

export function dayNumberToSolarHijri(dayNumber: DayNumber): CivilDate {
  let year = Math.floor((dayNumber - EPOCH) / 365.2424) + 1;
  while (yearStart(year) > dayNumber) year -= 1;
  while (yearStart(year + 1) <= dayNumber) year += 1;
  const dayOfYear = dayNumber - yearStart(year);
  const month =
    dayOfYear < 186 ? Math.floor(dayOfYear / 31) + 1 : Math.floor((dayOfYear - 186) / 30) + 7;
  return { year, month, day: dayNumber - solarHijriToDayNumber({ year, month, day: 1 }) + 1 };
}
