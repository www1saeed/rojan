import type { CalendarEngine } from '@rojan/calendar-core';
import { occurrencesBetween, type PersonalOccurrence } from './occurrences';
import { fromInstant, minutesToClock, toInstant } from './time';
import { DAY_MINUTES, type PersonalEvent } from './types';

const MINUTE = 60_000;

export interface DueReminder {
  readonly occurrence: PersonalOccurrence;
  /** The entry of the event's reminders that is due. */
  readonly minutes: number;
  /** When to remind, in milliseconds since 1970. */
  readonly at: number;
}

/** A reminder of an all-day event as a number of days before it and a time on that day. */
export function allDayReminder(minutes: number): { days: number; time: string } {
  const days = Math.max(0, Math.ceil(minutes / DAY_MINUTES));
  return { days, time: minutesToClock(days * DAY_MINUTES - minutes) };
}

function reminderTime(occurrence: PersonalOccurrence, minutes: number, viewerZone: string): number {
  const { event, eventDay } = occurrence;
  if (event.time) {
    return toInstant(eventDay, event.time.start, event.time.zone) - minutes * MINUTE;
  }
  // All-day events have no zone, so "9 o'clock" is meant where the user is.
  const { days, time } = allDayReminder(minutes);
  return toInstant(eventDay - days, time, viewerZone);
}

/** Reminders due later than "after" and not later than "until", sorted by time. */
export function remindersBetween(
  engine: CalendarEngine,
  events: readonly PersonalEvent[],
  after: number,
  until: number,
  viewerZone: string,
): DueReminder[] {
  const due: DueReminder[] = [];
  const dayAt = (instant: number) => fromInstant(instant, viewerZone).day;
  for (const event of events) {
    const { reminders = [] } = event;
    if (reminders.length === 0) continue;
    // One day of reserve on each side for the times of all-day events and for clock changes.
    const first = dayAt(after + Math.min(...reminders) * MINUTE) - 1;
    const last = dayAt(until + Math.max(...reminders) * MINUTE) + 1;
    for (const occurrence of occurrencesBetween(engine, [event], first, last, viewerZone)) {
      for (const minutes of reminders) {
        const at = reminderTime(occurrence, minutes, viewerZone);
        if (at > after && at <= until) due.push({ occurrence, minutes, at });
      }
    }
  }
  return due.sort((a, b) => a.at - b.at);
}
