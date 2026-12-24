import type { CalendarEngine, DayNumber } from '@rojan/calendar-core';
import { fromInstant, isoToDay, toInstant } from './time';
import type { ClockTime, PersonalEvent, Recurrence } from './types';

/** One appearance of an event, as seen in the viewer's time zone. */
export interface PersonalOccurrence {
  readonly event: PersonalEvent;
  /** Step within the series; 0 for a single event. */
  readonly step: number;
  /** Day on which this occurrence starts in the event's own time zone. */
  readonly eventDay: DayNumber;
  readonly firstDay: DayNumber;
  readonly lastDay: DayNumber;
  /** Absent for all-day events. */
  readonly time?: { readonly start: ClockTime; readonly end: ClockTime };
}

const monthsPerStep = ({ frequency, interval }: Recurrence): number =>
  frequency === 'yearly' ? 12 * interval : interval;
const daysPerStep = ({ frequency, interval }: Recurrence): number =>
  frequency === 'weekly' ? 7 * interval : interval;
const byMonth = ({ frequency }: Recurrence): boolean =>
  frequency === 'monthly' || frequency === 'yearly';

/** The day of a step; undefined if it is skipped, Infinity beyond the supported range. */
function dayOfStep(
  engine: CalendarEngine,
  recurrence: Recurrence,
  start: DayNumber,
  step: number,
): DayNumber | undefined {
  if (!byMonth(recurrence)) return start + step * daysPerStep(recurrence);
  const { calendar, anchor, missingDay } = recurrence;
  const index = anchor.year * 12 + anchor.month - 1 + step * monthsPerStep(recurrence);
  const year = Math.floor(index / 12);
  const month = index - year * 12 + 1;
  if (year > engine.yearRange(calendar).last) return Infinity;
  const length = engine.monthLength(calendar, year, month);
  const at = (day: number): DayNumber => engine.toDayNumber({ calendar, year, month, day });
  if (anchor.day <= length) return at(anchor.day);
  if (missingDay === 'skip') return undefined;
  return missingDay === 'last-valid-day' ? at(length) : at(length) + 1;
}

/** A step that is certainly not after the given day. */
function stepBefore(
  engine: CalendarEngine,
  recurrence: Recurrence,
  start: DayNumber,
  day: DayNumber,
): number {
  if (day <= start) return 0;
  if (!byMonth(recurrence)) return Math.floor((day - start) / daysPerStep(recurrence));
  const { calendar, anchor } = recurrence;
  const date = engine.fromDayNumber(Math.min(day, engine.range.last), calendar);
  const months = (date.year - anchor.year) * 12 + date.month - anchor.month;
  // One step of reserve: "next-valid-day" can push a date into the following month.
  return Math.max(0, Math.floor(months / monthsPerStep(recurrence)) - 1);
}

/** Start days of an event between two days, both included, in the event's own time zone. */
function* starts(
  engine: CalendarEngine,
  event: PersonalEvent,
  from: DayNumber,
  to: DayNumber,
): Generator<{ step: number; day: DayNumber }> {
  const start = isoToDay(engine, event.startDate);
  const { recurrence } = event;
  if (!recurrence) {
    if (start >= from && start <= to) yield { step: 0, day: start };
    return;
  }
  const { end, removed } = recurrence;
  const count = end && 'count' in end ? end.count : Infinity;
  const last = end && 'until' in end ? Math.min(to, isoToDay(engine, end.until)) : to;
  // With skipped days, only going through the series from its beginning tells how many are left.
  const mustCount = count !== Infinity && recurrence.missingDay === 'skip' && byMonth(recurrence);
  let step = mustCount ? 0 : stepBefore(engine, recurrence, start, from);
  let used = step;
  for (; used < count; step += 1) {
    const day = dayOfStep(engine, recurrence, start, step);
    if (day === undefined) {
      if (mustCount || count === Infinity) continue;
    } else {
      if (day > last) return;
      if (day >= from && !removed.includes(step)) yield { step, day };
    }
    used += 1;
  }
}

/** All occurrences that touch the days from first to last, sorted by day and time. */
export function occurrencesBetween(
  engine: CalendarEngine,
  events: readonly PersonalEvent[],
  first: DayNumber,
  last: DayNumber,
  viewerZone: string,
): PersonalOccurrence[] {
  const found: PersonalOccurrence[] = [];
  for (const event of events) {
    const length = isoToDay(engine, event.endDate) - isoToDay(engine, event.startDate);
    const { time } = event;
    // Another time zone can move an event by one day in either direction.
    const reserve = time ? 1 : 0;
    for (const { step, day } of starts(engine, event, first - length - reserve, last + reserve)) {
      if (!time) {
        found.push({ event, step, eventDay: day, firstDay: day, lastDay: day + length });
        continue;
      }
      const startInstant = toInstant(day, time.start, time.zone);
      const endInstant = Math.max(startInstant, toInstant(day + length, time.end, time.zone));
      const start = fromInstant(startInstant, viewerZone);
      const end = fromInstant(endInstant, viewerZone);
      // An event that ends at midnight does not touch the day that begins then.
      const lastDay = end.time === '00:00' && end.day > start.day ? end.day - 1 : end.day;
      if (lastDay < first || start.day > last) continue;
      found.push({
        event,
        step,
        eventDay: day,
        firstDay: start.day,
        lastDay,
        time: { start: start.time, end: end.time },
      });
    }
  }
  return found.sort(
    (a, b) =>
      a.firstDay - b.firstDay ||
      (a.time?.start ?? '').localeCompare(b.time?.start ?? '') ||
      a.event.title.localeCompare(b.event.title),
  );
}

/** Start day of the first step, removed or not. It differs from startDate after a correction. */
export function firstDayOf(engine: CalendarEngine, event: PersonalEvent): DayNumber {
  const start = isoToDay(engine, event.startDate);
  const day = event.recurrence && dayOfStep(engine, event.recurrence, start, 0);
  return day ?? start;
}
