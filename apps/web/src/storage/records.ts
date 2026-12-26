import type { CalendarEngine } from '@rojan/calendar-core';
import {
  checkCategory,
  checkDeletion,
  checkEvent,
  checkFast,
  checkTask,
  checkTaskList,
  checkTemplate,
  type PersonalChange,
  type Checked,
  type PersonalDataRepository,
} from '@rojan/event-engine';

type Loaded = Awaited<ReturnType<PersonalDataRepository['load']>>;

export const TABLES = [
  'events',
  'categories',
  'tasks',
  'lists',
  'phrases',
  'templates',
  'fasts',
  'deletions',
] as const satisfies (keyof PersonalChange)[];

/** Checks what was stored. Unreadable records are counted and stay where they are. */
export function checkRecords(
  engine: CalendarEngine,
  stored: Record<keyof PersonalChange, readonly unknown[]>,
): Loaded {
  const valid = <T>(records: Checked<T>[]): T[] =>
    records.flatMap((record) => ('value' in record ? [record.value] : []));
  const { events, categories, deletions } = stored;
  const tasks = valid(stored.tasks.map((record) => checkTask(engine, record)));
  const lists = valid(stored.lists.map((record) => checkTaskList(record)));
  const phrases = valid(stored.phrases.map((record) => checkTaskList(record)));
  const templates = valid(stored.templates.map((record) => checkTemplate(record)));
  const fasts = valid(stored.fasts.map((record) => checkFast(engine, record)));
  // A broken one is no loss for the user, so it is not counted.
  const gone = valid(deletions.map((record) => checkDeletion(record)));
  const data = {
    events: valid(events.map((record) => checkEvent(engine, record))),
    categories: valid(categories.map((record) => checkCategory(record))),
    ...(tasks.length > 0 ? { tasks } : {}),
    ...(lists.length > 0 ? { lists } : {}),
    ...(phrases.length > 0 ? { phrases } : {}),
    ...(templates.length > 0 ? { templates } : {}),
    ...(fasts.length > 0 ? { fasts } : {}),
    ...(gone.length > 0 ? { deletions: gone } : {}),
  };
  const total =
    events.length +
    categories.length +
    stored.tasks.length +
    stored.lists.length +
    stored.templates.length +
    stored.fasts.length;
  const readable =
    data.events.length +
    data.categories.length +
    tasks.length +
    lists.length +
    templates.length +
    fasts.length;
  return { data, unreadable: total - readable };
}
