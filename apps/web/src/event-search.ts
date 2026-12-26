import type { DayNumber } from '@rojan/calendar-core';
import {
  occurrencesBetween,
  type PersonalEvent,
  type PersonalOccurrence,
} from '@rojan/event-engine';
import { engine } from './calendar';
import { titlesOf } from './people/titles';
import { textFilter } from './search';

/** Most series come back soon; only the others need a look further ahead. */
const STEPS = [60, 800, 8000, Infinity];

export interface FoundEvents {
  /** The next occurrence of each event, soonest first. */
  readonly coming: readonly PersonalOccurrence[];
  /** The last occurrence of events that are over, latest first. */
  readonly past: readonly PersonalOccurrence[];
}

/** Finds the user's events by title, place, notes and category. Each appears once. */
export function searchEvents(
  events: readonly PersonalEvent[],
  categoryName: (id: string | undefined) => string | undefined,
  query: string,
  today: DayNumber,
  zone: string,
): FoundEvents {
  const matches = textFilter(query);
  const coming: PersonalOccurrence[] = [];
  const past: PersonalOccurrence[] = [];
  for (const event of events) {
    const { location, description, categoryId } = event;
    const text = [...titlesOf(event), location, description, categoryName(categoryId)].filter(
      Boolean,
    );
    if (!matches(text.join('\n'))) continue;
    const next = nextOccurrence(event, today, zone);
    if (next) coming.push(next);
    else {
      const last = occurrencesBetween(engine, [event], engine.range.first, today, zone).at(-1);
      if (last) past.push(last);
    }
  }
  const byStart = (a: PersonalOccurrence, b: PersonalOccurrence) =>
    a.firstDay - b.firstDay || (a.time?.start ?? '').localeCompare(b.time?.start ?? '');
  return { coming: coming.sort(byStart), past: past.sort((a, b) => byStart(b, a)) };
}

function nextOccurrence(event: PersonalEvent, today: DayNumber, zone: string) {
  for (const step of event.recurrence ? STEPS : [Infinity]) {
    const end = Math.min(today + step, engine.range.last);
    const [found] = occurrencesBetween(engine, [event], today, end, zone);
    if (found || end === engine.range.last) return found;
  }
  return undefined;
}
