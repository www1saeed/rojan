import { marchEquinox, sunAt } from '@rojan/calendar-core/astronomy';
import type { DayNumber } from '@rojan/calendar-core';
import { engine } from '../../calendar';

const CALENDAR = 'solar-hijri';
/** Standard time of Iran, on which the rule is based, in days. */
const TEHRAN = 3.5 / 24;
/** Closer to noon than this, the calculation cannot decide. */
const UNCERTAIN_MINUTES = 3;

export interface NewYear {
  readonly year: number;
  /** 1 Farvardin, from the calendar engine and not from the equinox. */
  readonly day: DayNumber;
  /** Civil day and minute of the day of the equinox in Tehran. */
  readonly equinox: { readonly day: DayNumber; readonly minute: number };
  /** From the noon before 1 Farvardin to the equinox, 0 to 24. */
  readonly hours: number;
  readonly uncertain: boolean;
  /** Julian Date in universal time. */
  readonly julianDate: number;
  /** Whether this year has 366 days. */
  readonly leap: boolean;
}

export const newYearDay = (year: number): DayNumber =>
  engine.toDayNumber({ calendar: CALENDAR, year, month: 1, day: 1 });

export function newYear(year: number): NewYear {
  const day = newYearDay(year);
  // A Julian Date is a whole number at noon.
  const julianDate = marchEquinox(year + 621);
  const local = julianDate + TEHRAN;
  const minutes = Math.round((local + 0.5) * 1440);
  const hours = (local - (day - 1)) * 24;
  return {
    year,
    day,
    equinox: { day: Math.floor(minutes / 1440), minute: minutes % 1440 },
    hours,
    julianDate,
    uncertain: Math.min(Math.abs(hours), Math.abs(24 - hours)) * 60 < UNCERTAIN_MINUTES,
    leap: engine.monthLength(CALENDAR, year, 12) === 30,
  };
}

/** Years around one of them, moved so that all are supported. */
export function yearsAround(year: number, count: number): number[] {
  const { first, last } = engine.yearRange(CALENDAR);
  const start = Math.max(first, Math.min(last - count + 1, year - Math.floor(count / 2)));
  return Array.from({ length: count }, (_, i) => start + i);
}

const LATITUDE = 35.7;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Sun and earth at noon in Tehran. */
export function sunOn(day: DayNumber) {
  const { longitude, declination, distance } = sunAt(day - TEHRAN);
  // The sun rises when its upper edge appears, and the air lifts it a little.
  const cosine =
    (Math.sin(radians(-0.833)) - Math.sin(radians(LATITUDE)) * Math.sin(radians(declination))) /
    (Math.cos(radians(LATITUDE)) * Math.cos(radians(declination)));
  return {
    longitude,
    declination,
    distance,
    millionKm: distance * 149.5979,
    /** Of the earth on its way, in kilometres per second. */
    speed: 29.7847 * Math.sqrt(2 / distance - 1),
    /** Length of the day in Tehran in minutes. */
    daylight: Math.round((Math.acos(cosine) / Math.PI) * 1440),
  };
}

/** The remainder that decides about a leap year in the cycle of 33 years. */
export const cycleRemainder = (year: number): number => (8 * year + 21) % 33;
