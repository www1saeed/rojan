import type { CalendarEngine, DayNumber } from '@rojan/calendar-core';
import {
  isoToDay,
  occurrencesBetween,
  startOfStep,
  toInstant,
  type PersonalEvent,
} from '@rojan/event-engine';
import { formatUtc } from './format';
import { EXPANDED_YEARS, ruleOf, YEAR } from './write';

const DAY = 86_400_000;
const UNIX_EPOCH_DAY = 2440588;

/** An event as the calendar database of Android keeps it (CalendarContract.Events). */
export interface CalendarRow {
  readonly title: string;
  readonly location: string;
  readonly description: string;
  readonly allDay: boolean;
  /** IANA name; UTC for all-day events. */
  readonly zone: string;
  /** Milliseconds since 1970; for all-day events, midnight in UTC. */
  readonly start: number;
  /** For a single event. */
  readonly end?: number;
  /** For a repeating event: rule, length and removed occurrences. */
  readonly rule?: string;
  readonly duration?: string;
  readonly removed?: string;
}

/**
 * One row, or several for a series without a rule that other calendars understand: then the
 * occurrences of last year and the next few years are written one by one.
 */
export function calendarRows(
  engine: CalendarEngine,
  event: PersonalEvent,
  today: DayNumber,
): readonly CalendarRow[] {
  const { time, recurrence } = event;
  const length = isoToDay(engine, event.endDate) - isoToDay(engine, event.startDate);
  const instant = (day: DayNumber, clock: string | undefined): number =>
    time && clock ? toInstant(day, clock, time.zone) : (day - UNIX_EPOCH_DAY) * DAY;
  const row = (day: DayNumber): CalendarRow & { end: number } => {
    const start = instant(day, time?.start);
    return {
      title: event.title,
      location: event.location ?? '',
      description: event.description ?? '',
      allDay: !time,
      zone: time?.zone ?? 'UTC',
      start,
      end: time ? Math.max(start, instant(day + length, time.end)) : instant(day + length + 1, ''),
    };
  };
  const first = isoToDay(engine, event.startDate);
  if (!recurrence) return [row(first)];

  const rule = ruleOf(engine, event);
  if (rule === undefined) {
    const last = Math.min(today + EXPANDED_YEARS * YEAR, engine.range.last);
    const from = Math.max(today - YEAR, engine.range.first);
    return occurrencesBetween(engine, [event], from, last, time?.zone ?? 'UTC').map(
      ({ eventDay }) => row(eventDay),
    );
  }
  const { end, ...series } = row(first);
  const removed = recurrence.removed.flatMap((step) => {
    const day = startOfStep(engine, event, step);
    return day === undefined ? [] : [formatUtc(instant(day, time?.start))];
  });
  return [
    {
      ...series,
      rule,
      duration: time ? `P${(end - series.start) / 1000}S` : `P${length + 1}D`,
      ...(removed.length > 0 && { removed: removed.join(',') }),
    },
  ];
}
