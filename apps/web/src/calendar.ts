import {
  CALENDAR_KINDS,
  type CalendarDate,
  type CalendarKind,
  type DayNumber,
} from '@rojan/calendar-core';
import { bundledData, createBundledEngine, createEventCalendar } from '@rojan/calendar-data';

export const engine = createBundledEngine();
export const eventCalendar = createEventCalendar(engine, bundledData);

// Every day the app can select lies in a year that is fully supported in all three calendars.
const ranges = CALENDAR_KINDS.map((calendar) => {
  const { first, last } = engine.yearRange(calendar);
  return {
    first: engine.toDayNumber({ calendar, year: first, month: 1, day: 1 }),
    last: engine.toDayNumber({ calendar, year: last + 1, month: 1, day: 1 }) - 1,
  };
});
export const FIRST_DAY = Math.max(...ranges.map(({ first }) => first));
export const LAST_DAY = Math.min(...ranges.map(({ last }) => last));

export const isSelectable = (day: DayNumber): boolean => day >= FIRST_DAY && day <= LAST_DAY;

export const clampDay = (day: DayNumber): DayNumber => Math.min(LAST_DAY, Math.max(FIRST_DAY, day));

export const moveMonths = (day: DayNumber, calendar: CalendarKind, months: number): DayNumber => {
  const date = engine.fromDayNumber(day, calendar);
  const { first, last } = engine.yearRange(calendar);
  const year = Math.floor((date.year * 12 + date.month - 1 + months) / 12);
  if (year < first || year > last) return day;
  return clampDay(engine.toDayNumber(engine.addMonths(date, months)));
};

/** The day in another month of the same calendar; the day of the month is kept if it exists. */
export const withMonth = (date: CalendarDate, year: number, month: number): DayNumber =>
  moveMonths(engine.toDayNumber(date), date.calendar, (year - date.year) * 12 + month - date.month);

/** The weekly day of rest that belongs to the main calendar. */
export const isRestDay = (day: DayNumber, primary: CalendarKind): boolean =>
  engine.weekday(day) === (primary === 'gregorian' ? 0 : 5);
