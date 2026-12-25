import type { CalendarDate, DayNumber } from '@rojan/calendar-core';

// The calendar engine knows only the years around ours. History needs all of them.

/** From a number of days since 1 March 4801 BCE, for a cycle of four years. */
function dateOf(days: number, centuries: number): CalendarDate {
  const year = Math.floor((4 * days + 3) / 1461);
  const rest = days - Math.floor((1461 * year) / 4);
  const month = Math.floor((5 * rest + 2) / 153);
  return {
    calendar: 'gregorian',
    year: 100 * centuries + year - 4800 + Math.floor(month / 10),
    month: month + 3 - 12 * Math.floor(month / 10),
    day: rest - Math.floor((153 * month + 2) / 5) + 1,
  };
}

/** The Julian calendar. The year 0 is 1 BCE. */
export const julianDate = (day: DayNumber): CalendarDate => dateOf(day + 32_082, 0);

/** The Gregorian calendar, extended to the time before it. The year 0 is 1 BCE. */
export function gregorianDate(day: DayNumber): CalendarDate {
  const days = day + 32_044;
  const centuries = Math.floor((4 * days + 3) / 146_097);
  return dateOf(days - Math.floor((146_097 * centuries) / 4), centuries);
}

/** 15 October 1582, the first day of the Gregorian calendar. */
const REFORM = 2_299_161;
/** The date as history books give it. */
export const historicalDate = (day: DayNumber): CalendarDate =>
  day < REFORM ? julianDate(day) : gregorianDate(day);
