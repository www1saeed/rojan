import type { CalendarEngine, DayNumber } from '@rojan/calendar-core';
import {
  fromInstant,
  isoToDay,
  occurrencesBetween,
  startOfStep,
  toInstant,
  type PersonalEvent,
} from '@rojan/event-engine';
import { formatUtc } from './format';
import { EXPANDED_YEARS, ruleOf, YEAR } from './write';

/** Days before today for which occurrences are written one by one. */
const PAST = YEAR;
const DAY = 86_400_000;
const UNIX_EPOCH_DAY = 2440588;

/** An event as the calendar database of Android keeps it (CalendarContract.Events). */
export interface CalendarRow {
  /** Empty for a whole event; the step for an occurrence that is written on its own. */
  readonly key: string;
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

/** An event as it should be in the other calendar. */
export interface EventCopy {
  readonly rows: readonly CalendarRow[];
  /** Earlier occurrences are not written one by one. */
  readonly since: number;
  /** Whether an occurrence of the event starts then. */
  readonly occursAt: (start: number) => boolean;
}

export function copyOf(engine: CalendarEngine, event: PersonalEvent, today: DayNumber): EventCopy {
  const zone = event.time?.zone ?? 'UTC';
  return {
    rows: calendarRows(engine, event, today),
    since: (today - PAST - UNIX_EPOCH_DAY) * DAY,
    occursAt(start) {
      const { day } = fromInstant(start, zone);
      return occurrencesBetween(engine, [event], day, day, zone).some((o) => o.eventDay === day);
    },
  };
}

const minutes = (clock: string): number => {
  const [hour = 0, minute = 0] = clock.split(':').map(Number);
  return hour * 60 + minute;
};

/**
 * One row, or several for a series without a rule that other calendars understand: then the
 * occurrences of last year and the next few years are written one by one.
 */
function calendarRows(
  engine: CalendarEngine,
  event: PersonalEvent,
  today: DayNumber,
): readonly CalendarRow[] {
  const { time, recurrence } = event;
  const length = isoToDay(engine, event.endDate) - isoToDay(engine, event.startDate);
  const instant = (day: DayNumber, clock: string | undefined): number =>
    time && clock ? toInstant(day, clock, time.zone) : (day - UNIX_EPOCH_DAY) * DAY;
  const row = (day: DayNumber, key = ''): CalendarRow & { end: number } => {
    const start = instant(day, time?.start);
    return {
      key,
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
    const from = Math.max(today - PAST, engine.range.first);
    return occurrencesBetween(engine, [event], from, last, time?.zone ?? 'UTC').map(
      ({ step, eventDay }) => row(eventDay, String(step)),
    );
  }
  // By the clock: during the first occurrence, daylight saving time may begin or end.
  const seconds = time
    ? Math.max(0, length * 1440 + minutes(time.end) - minutes(time.start)) * 60
    : 0;
  const { end: _, ...series } = row(first);
  const removed = recurrence.removed.flatMap((step) => {
    const day = startOfStep(engine, event, step);
    return day === undefined ? [] : [formatUtc(instant(day, time?.start))];
  });
  return [
    {
      ...series,
      rule,
      duration: time ? `P${seconds}S` : `P${length + 1}D`,
      ...(removed.length > 0 && { removed: removed.join(',') }),
    },
  ];
}
