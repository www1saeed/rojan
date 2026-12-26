import type { CalendarEngine } from '@rojan/calendar-core';
import {
  checkCategory,
  checkDeletion,
  checkEvent,
  type Checked,
  type PersonalDataRepository,
} from '@rojan/event-engine';

type Loaded = Awaited<ReturnType<PersonalDataRepository['load']>>;

/** Checks what was stored. Unreadable records are counted and stay where they are. */
export function checkRecords(
  engine: CalendarEngine,
  events: readonly unknown[],
  categories: readonly unknown[],
  deletions: readonly unknown[],
): Loaded {
  const valid = <T>(records: Checked<T>[]): T[] =>
    records.flatMap((record) => ('value' in record ? [record.value] : []));
  // A broken one is no loss for the user, so it is not counted.
  const gone = valid(deletions.map((record) => checkDeletion(record)));
  const data = {
    events: valid(events.map((record) => checkEvent(engine, record))),
    categories: valid(categories.map((record) => checkCategory(record))),
    ...(gone.length > 0 ? { deletions: gone } : {}),
  };
  const total = events.length + categories.length;
  return { data, unreadable: total - data.events.length - data.categories.length };
}
