import type { CalendarEngine, CalendarKind, CivilDate, DayNumber } from '@rojan/calendar-core';
import { fromInstant, isoToDay, toInstant } from './time';
import type { ClockTime, MonthPosition, PersonalEvent, Recurrence } from './types';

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

/** Several days a week, as a repeating pattern of day offsets. */
function weekPattern(engine: CalendarEngine, { week, interval }: Recurrence, start: DayNumber) {
  if (!week) return undefined;
  const inWeek = (weekday: number): number => (weekday - week.start + 7) % 7;
  const startOffset = inWeek(engine.weekday(start));
  const offsets = week.days.map(inWeek).sort((a, b) => a - b);
  return {
    offsets,
    firstDay: start - startOffset,
    /** Position of step 0 within the pattern. */
    position: offsets.indexOf(startOffset),
    length: 7 * interval,
  };
}

/** The first Monday, or the last Friday, of a month; undefined if the month has no fifth one. */
export function dayOfPosition(
  engine: CalendarEngine,
  calendar: CalendarKind,
  year: number,
  month: number,
  { nth, weekday }: MonthPosition,
): DayNumber | undefined {
  const begin = engine.toDayNumber({ calendar, year, month, day: 1 });
  const length = engine.monthLength(calendar, year, month);
  const first = (weekday - engine.weekday(begin) + 7) % 7;
  const offset = first + 7 * (nth === -1 ? Math.floor((length - 1 - first) / 7) : nth - 1);
  return offset < length ? begin + offset : undefined;
}

/** Whether some steps have no day at all. */
const canSkip = (recurrence: Recurrence): boolean =>
  byMonth(recurrence) &&
  (recurrence.position ? recurrence.position.nth === 5 : recurrence.missingDay === 'skip');

/** The day of a step; undefined if it is skipped, Infinity beyond the supported range. */
function dayOfStep(
  engine: CalendarEngine,
  recurrence: Recurrence,
  start: DayNumber,
  step: number,
): DayNumber | undefined {
  const pattern = weekPattern(engine, recurrence, start);
  if (pattern) {
    const { offsets, firstDay, position, length } = pattern;
    const index = position + step;
    return (
      firstDay + Math.floor(index / offsets.length) * length + offsets[index % offsets.length]!
    );
  }
  if (!byMonth(recurrence)) return start + step * daysPerStep(recurrence);
  const { calendar, anchor, missingDay, position } = recurrence;
  const index = anchor.year * 12 + anchor.month - 1 + step * monthsPerStep(recurrence);
  const year = Math.floor(index / 12);
  const month = index - year * 12 + 1;
  if (year > engine.yearRange(calendar).last) return Infinity;
  if (position) return dayOfPosition(engine, calendar, year, month, position);
  const length = engine.monthLength(calendar, year, month);
  const at = (day: number): DayNumber => engine.toDayNumber({ calendar, year, month, day });
  if (anchor.day <= length) return at(anchor.day);
  if (missingDay === 'skip') return undefined;
  return missingDay === 'last-valid-day' ? at(length) : at(length) + 1;
}

/** All steps before this one are before the given day. */
function stepBefore(
  engine: CalendarEngine,
  recurrence: Recurrence,
  start: DayNumber,
  day: DayNumber,
): number {
  if (day <= start) return 0;
  const pattern = weekPattern(engine, recurrence, start);
  if (pattern) {
    const weeks = Math.floor((day - pattern.firstDay) / pattern.length);
    return Math.max(0, weeks * pattern.offsets.length - pattern.position);
  }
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
  const mustCount = count !== Infinity && canSkip(recurrence);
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

/** Start day of a step, removed or not; undefined if it is skipped or beyond the range. */
export function startOfStep(
  engine: CalendarEngine,
  event: PersonalEvent,
  step: number,
): DayNumber | undefined {
  const start = isoToDay(engine, event.startDate);
  if (!event.recurrence) return step === 0 ? start : undefined;
  const day = dayOfStep(engine, event.recurrence, start, step);
  return day !== undefined && day <= engine.range.last ? day : undefined;
}

/** Start day of the first step, removed or not. It differs from startDate after a correction. */
export function firstDayOf(engine: CalendarEngine, event: PersonalEvent): DayNumber {
  return startOfStep(engine, event, 0) ?? isoToDay(engine, event.startDate);
}

/**
 * The first day of a series after another day, with the rule of a series that begins there. Undefined
 * if the series is over by then.
 */
export function nextOf(
  engine: CalendarEngine,
  startDate: string,
  recurrence: Recurrence,
  after: DayNumber,
): { readonly day: DayNumber; readonly recurrence: Recurrence } | undefined {
  const start = isoToDay(engine, startDate);
  const { calendar, anchor, end } = recurrence;
  const count = end && 'count' in end ? end.count : Infinity;
  const last = end && 'until' in end ? isoToDay(engine, end.until) : engine.range.last;
  let used = 0;
  for (let step = 0; used < count; step += 1) {
    const day = dayOfStep(engine, recurrence, start, step);
    if (day === undefined) continue;
    if (day > last) return undefined;
    if (day > after) {
      const month = anchor.year * 12 + anchor.month - 1 + step * monthsPerStep(recurrence);
      return {
        day,
        recurrence: {
          ...recurrence,
          // The 31st stays the 31st, even if this month ended before it.
          anchor: byMonth(recurrence)
            ? { year: Math.floor(month / 12), month: (month % 12) + 1, day: anchor.day }
            : civil(engine.fromDayNumber(day, calendar)),
          ...(count === Infinity ? {} : { end: { count: count - used } }),
          removed: [],
        },
      };
    }
    used += 1;
  }
  return undefined;
}

const civil = ({ year, month, day }: CivilDate): CivilDate => ({ year, month, day });
