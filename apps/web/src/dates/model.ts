import type { CalendarKind, DayNumber } from '@rojan/calendar-core';
import { engine } from '../calendar';

/** The same day some months later; where a month is too short, its last day. */
export function addMonths(day: DayNumber, months: number, calendar: CalendarKind): DayNumber {
  const from = engine.fromDayNumber(day, calendar);
  const index = from.year * 12 + from.month - 1 + months;
  const year = Math.floor(index / 12);
  const month = index - year * 12 + 1;
  const length = engine.monthLength(calendar, year, month);
  return engine.toDayNumber({ calendar, year, month, day: Math.min(from.day, length) });
}

export interface Period {
  readonly years: number;
  readonly months: number;
  readonly days: number;
}

/** Completed years and months of a calendar, and the days that are left. */
export function periodBetween(first: DayNumber, last: DayNumber, calendar: CalendarKind): Period {
  const from = engine.fromDayNumber(first, calendar);
  const to = engine.fromDayNumber(last, calendar);
  let months = (to.year - from.year) * 12 + to.month - from.month;
  if (addMonths(first, months, calendar) > last) months -= 1;
  return {
    years: Math.floor(months / 12),
    months: months % 12,
    days: last - addMonths(first, months, calendar),
  };
}

export const UNITS = ['days', 'weeks', 'months', 'years'] as const;
export type Unit = (typeof UNITS)[number];

/** A date moved by an amount; undefined beyond the years that the calendars cover. */
export function shifted(
  day: DayNumber,
  amount: number,
  unit: Unit,
  calendar: CalendarKind,
): DayNumber | undefined {
  try {
    const found =
      unit === 'days' || unit === 'weeks'
        ? day + amount * (unit === 'weeks' ? 7 : 1)
        : addMonths(day, amount * (unit === 'years' ? 12 : 1), calendar);
    return found >= engine.range.first && found <= engine.range.last ? found : undefined;
  } catch {
    return undefined;
  }
}
