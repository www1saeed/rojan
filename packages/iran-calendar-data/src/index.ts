import type { CalendarEngine } from '@rojan/calendar-core';
import {
  bundledData,
  createBundledEngine,
  createEventCalendar,
  type EventCalendar,
} from '@rojan/calendar-data';

export {
  CALENDAR_KINDS,
  CalendarDataError,
  civilDateAt,
  createCalendarEngine,
  InvalidDateError,
  SUPPORTED_SOLAR_YEARS,
  UnsupportedDateError,
  type CalendarDate,
  type CalendarEngine,
  type CalendarEngineOptions,
  type CalendarKind,
  type CivilDate,
  type DateStatus,
  type DayNumber,
  type LunarMonthRecord,
  type Weekday,
} from '@rojan/calendar-core';
export {
  bundledData,
  createEventCalendar,
  EVENT_CATEGORIES,
  type CalendarDataSet,
  type CalendarEvent,
  type DataSource,
  type EasterRule,
  type EventCalendar,
  type EventCategory,
  type EventOccurrence,
  type EventRule,
  type FixedRule,
  type WeekdayRule,
} from '@rojan/calendar-data';

export interface IranCalendar {
  /** Converts dates and calculates with them, using the announced lunar months. */
  readonly engine: CalendarEngine;
  /** Holidays and occasions on concrete days. */
  readonly events: EventCalendar;
}

/** The calendar with all data of this package. */
export function createIranCalendar(): IranCalendar {
  const engine = createBundledEngine();
  return { engine, events: createEventCalendar(engine, bundledData) };
}
