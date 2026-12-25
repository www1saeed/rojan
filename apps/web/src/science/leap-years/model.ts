import { marchEquinox } from '@rojan/calendar-core/astronomy';
import { engine } from '../../calendar';
import { newYear } from '../new-year/model';

/** The calculation of the equinox is valid for these gregorian years. */
export const FIRST = 1000;
export const LAST = 3000;
/** From one March equinox to the next in days, on average around the year 2000. */
export const EQUINOX_YEAR = 365.24237;

export interface LeapRule {
  readonly leaps: number;
  readonly cycle: number;
}
export const RULES = {
  julian: { leaps: 1, cycle: 4 },
  gregorian: { leaps: 97, cycle: 400 },
  persian: { leaps: 8, cycle: 33 },
} as const satisfies Record<string, LeapRule>;

export const yearLength = ({ leaps, cycle }: LeapRule): number => 365 + leaps / cycle;

/** After how many years a rule is wrong by a day. */
export const yearsPerDay = (rule: LeapRule): number =>
  1 / Math.abs(yearLength(rule) - EQUINOX_YEAR);

/** By how many days the equinox has moved in the calendar since the first year; negative: earlier. */
export const drift = (rule: LeapRule, year: number): number =>
  marchEquinox(year) - marchEquinox(FIRST) - yearLength(rule) * (year - FIRST);

/** Day number of 1 March, also before a calendar was in use. */
function marchFirst(year: number, calendar: 'julian' | 'gregorian'): number {
  const y = year + 4800;
  const days = 1 + 365 * y + Math.floor(y / 4);
  return calendar === 'julian'
    ? days - 32083
    : days - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
}

/** The date of the equinox in universal time. */
export function equinoxDate(year: number, calendar: 'julian' | 'gregorian') {
  const day = Math.floor(marchEquinox(year) + 0.5) - marchFirst(year, calendar) + 1;
  if (day > 0) return { calendar: 'gregorian', year, month: 3, day } as const;
  const leap = year % 4 === 0 && (calendar === 'julian' || year % 100 !== 0 || year % 400 === 0);
  return { calendar: 'gregorian', year, month: 2, day: day + (leap ? 29 : 28) } as const;
}

export interface Position {
  /** Gregorian year. */
  readonly year: number;
  /** In days since the beginning of 19 March in Tehran. */
  readonly gregorian: number;
  /** In days since the noon before 1 Farvardin in Tehran. */
  readonly persian: number;
}

/** Where the equinox was in both calendars, for every year the app supports. */
export function positions(): Position[] {
  const { first, last } = engine.yearRange('solar-hijri');
  return Array.from({ length: last - first + 1 }, (_, i) => {
    const { equinox, hours } = newYear(first + i);
    const year = first + i + 621;
    const start = engine.toDayNumber({ calendar: 'gregorian', year, month: 3, day: 19 });
    return {
      year,
      gregorian: equinox.day - start + equinox.minute / 1440,
      persian: hours / 24,
    };
  });
}

/** Between the earliest and the latest, in minutes. */
export const spread = (values: readonly number[]): number =>
  Math.round((Math.max(...values) - Math.min(...values)) * 1440);
