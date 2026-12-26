import type { CalendarKind, DayNumber } from '@rojan/calendar-core';
import { engine } from './calendar';
import type { AppState } from './context';

/** The months of a calendar that some days touch, such as "March – April 2027". */
export function monthsOf(
  l10nFor: AppState['l10nFor'],
  calendar: CalendarKind,
  first: DayNumber,
  last: DayNumber,
): string {
  const names = l10nFor(calendar);
  const from = engine.fromDayNumber(first, calendar);
  const to = engine.fromDayNumber(last, calendar);
  if (from.year !== to.year) return `${names.monthAndYear(from)} – ${names.monthAndYear(to)}`;
  if (from.month === to.month) return names.monthAndYear(from);
  return `${names.monthName(calendar, from.month)} – ${names.monthAndYear(to)}`;
}

/** The first and the last day of a year, or of one of its months. */
export function daysOf(calendar: CalendarKind, year: number, month?: number) {
  const first = engine.toDayNumber({ calendar, year, month: month ?? 1, day: 1 });
  const last = month
    ? first + engine.monthLength(calendar, year, month) - 1
    : engine.toDayNumber({ calendar, year, month: 12, day: 1 }) +
      engine.monthLength(calendar, year, 12) -
      1;
  return { first, last };
}
