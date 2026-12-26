import type { DayNumber } from '@rojan/calendar-core';
import {
  isoToDay,
  occurrencesBetween,
  type PersonalEvent,
  type PersonalOccurrence,
} from '@rojan/event-engine';
import { engine } from '../calendar';

export const withCountdown = (
  countdowns: readonly string[],
  id: string,
  shown: boolean,
): readonly string[] => {
  if (countdowns.includes(id) === shown) return countdowns;
  return shown ? [...countdowns, id] : countdowns.filter((other) => other !== id);
};

/** The occurrence that is under way or comes next. A series can pause for years. */
function nextOf(event: PersonalEvent, today: DayNumber, zone: string) {
  const { last } = engine.range;
  // Another time zone can move an event by one day.
  const start = isoToDay(engine, event.startDate) - 1;
  const from = Math.max(today, start);
  for (const days of [400, 3000, last]) {
    const until = Math.min(from + days, last);
    const [found] = occurrencesBetween(engine, [event], today, until, zone);
    if (found) return found;
  }
  return undefined;
}

export interface Countdown {
  readonly occurrence: PersonalOccurrence;
  /** Negative if it has begun already. */
  readonly days: number;
}

/** The chosen events that are not over, the next one first. Deleted ones are left out. */
export const countdownsOf = (
  events: readonly PersonalEvent[],
  chosen: readonly string[],
  today: DayNumber,
  zone: string,
): readonly Countdown[] =>
  events
    .filter(({ id }) => chosen.includes(id))
    .flatMap((event) => {
      const occurrence = nextOf(event, today, zone);
      return occurrence ? [{ occurrence, days: occurrence.firstDay - today }] : [];
    })
    .sort((a, b) => a.days - b.days);
