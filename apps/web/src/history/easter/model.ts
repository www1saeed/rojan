import type { DayNumber } from '@rojan/calendar-core';
import { marchEquinox, moonElongation, SYNODIC_MONTH } from '@rojan/calendar-core/astronomy';
import { engine } from '../../calendar';

export const FIRST_YEAR = 1900;
export const LAST_YEAR = 2099;
/** The tables of the western churches, those of the orthodox churches, and the sky. */
export const RECKONINGS = ['western', 'orthodox', 'sky'] as const;
export type Reckoning = (typeof RECKONINGS)[number];

export interface Easter {
  /** 21 March of the calendar of the church, or the day of the equinox. */
  readonly spring: DayNumber;
  readonly fullMoon: DayNumber;
  readonly easter: DayNumber;
}

const march21 = (year: number): DayNumber =>
  engine.toDayNumber({ calendar: 'gregorian', year, month: 3, day: 21 });
/** The Julian calendar is behind by three days in 400 years. */
const julianMarch21 = (year: number): DayNumber =>
  march21(year) + Math.floor(year / 100) - Math.floor(year / 400) - 2;

const nextSunday = (day: DayNumber): DayNumber => day + 7 - ((day + 1) % 7);

/** Days from 21 March to the full moon in the Gregorian tables (as the US Naval Observatory does). */
function gregorianMoon(year: number): number {
  const c = Math.floor(year / 100);
  const golden = year % 19;
  const k = Math.floor((c - 17) / 25);
  const i = (c - Math.floor(c / 4) - Math.floor((c - k) / 3) + 19 * golden + 15) % 30;
  // Two exceptions keep the full moon before 19 April, and the dates within 19 years apart.
  return i === 29 || (i === 28 && golden > 10) ? i - 1 : i;
}

/** Local time of Jerusalem, for which the churches talked about the astronomical reckoning. */
const JERUSALEM = 35.2354 / 360;

function fullMoonAfter(julianDate: number): number {
  let time = julianDate;
  time += (((180 - moonElongation(time) + 360) % 360) / 360) * SYNODIC_MONTH;
  for (let i = 0; i < 6; i += 1) time += ((180 - moonElongation(time)) / 360) * SYNODIC_MONTH;
  return time;
}

export function easterOf(year: number, reckoning: Reckoning): Easter {
  if (reckoning === 'sky') {
    const equinox = marchEquinox(year);
    const dayAt = (time: number) => Math.floor(time + 0.5 + JERUSALEM);
    const fullMoon = dayAt(fullMoonAfter(equinox));
    return { spring: dayAt(equinox), fullMoon, easter: nextSunday(fullMoon) };
  }
  const spring = reckoning === 'western' ? march21(year) : julianMarch21(year);
  const fullMoon =
    spring + (reckoning === 'western' ? gregorianMoon(year) : (19 * (year % 19) + 15) % 30);
  return { spring, fullMoon, easter: nextSunday(fullMoon) };
}
