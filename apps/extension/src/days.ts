import {
  CALENDAR_KINDS,
  civilDateAt,
  type CalendarKind,
  type DayNumber,
} from '@rojan/calendar-core';
import {
  bundledData,
  createBundledEngine,
  createEventCalendar,
  type EventOccurrence,
} from '@rojan/calendar-data';

export const engine = createBundledEngine();
export const eventCalendar = createEventCalendar(engine, bundledData);

export const dayAt = (instant: Date, timeZone?: string): DayNumber =>
  engine.toDayNumber(civilDateAt(instant, timeZone));

/** One day in all three calendars, the main one first. */
export const datesOf = (day: DayNumber, primary: CalendarKind) =>
  [primary, ...CALENDAR_KINDS.filter((calendar) => calendar !== primary)].map((calendar) =>
    engine.fromDayNumber(day, calendar),
  );

export interface Holiday {
  readonly day: DayNumber;
  readonly occurrences: readonly EventOccurrence[];
}

/** The next days with a public holiday, after a day. Empty where the data ends. */
export function holidaysAfter(day: DayNumber, count: number): Holiday[] {
  const found: Holiday[] = [];
  for (let next = day + 1; next <= day + 366 && found.length < count; next += 1) {
    const occurrences = eventCalendar.on(next).filter(({ event }) => event.isHoliday);
    if (occurrences.length > 0) found.push({ day: next, occurrences });
  }
  return found;
}
