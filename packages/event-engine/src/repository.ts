import type {
  Category,
  Deletion,
  FastRecord,
  PersonalData,
  PersonalEvent,
  Phrase,
  Task,
  TaskList,
  Template,
} from './types';

interface RecordChange<T> {
  /** Records to add or to replace. */
  readonly put?: readonly T[];
  /** IDs to delete. */
  readonly remove?: readonly string[];
}

/** Everything in one change is stored together or not at all. */
export interface PersonalChange {
  readonly events?: RecordChange<PersonalEvent>;
  readonly categories?: RecordChange<Category>;
  readonly tasks?: RecordChange<Task>;
  readonly lists?: RecordChange<TaskList>;
  readonly phrases?: RecordChange<Phrase>;
  readonly templates?: RecordChange<Template>;
  readonly fasts?: RecordChange<FastRecord>;
  readonly deletions?: RecordChange<Deletion>;
}

export interface PersonalDataRepository {
  /** Unreadable records are left in place, left out of the data, and counted. */
  load(): Promise<{ readonly data: PersonalData; readonly unreadable: number }>;
  apply(change: PersonalChange): Promise<void>;
  /** Calls back when another tab changed the data. Returns a function that stops listening. */
  subscribe(listener: () => void): () => void;
}

function applyRecords<T extends { readonly id: string }>(
  records: readonly T[],
  { put = [], remove = [] }: RecordChange<T> = {},
): readonly T[] {
  const gone = new Set([...remove, ...put.map(({ id }) => id)]);
  return gone.size === 0 ? records : [...records.filter(({ id }) => !gone.has(id)), ...put];
}

export function applyChange(data: PersonalData, change: PersonalChange): PersonalData {
  const deletions = applyRecords(data.deletions ?? [], change.deletions);
  const tasks = applyRecords(data.tasks ?? [], change.tasks);
  const lists = applyRecords(data.lists ?? [], change.lists);
  const phrases = applyRecords(data.phrases ?? [], change.phrases);
  const templates = applyRecords(data.templates ?? [], change.templates);
  const fasts = applyRecords(data.fasts ?? [], change.fasts);
  return {
    events: applyRecords(data.events, change.events),
    categories: applyRecords(data.categories, change.categories),
    ...(tasks.length > 0 ? { tasks } : {}),
    ...(lists.length > 0 ? { lists } : {}),
    ...(phrases.length > 0 ? { phrases } : {}),
    ...(templates.length > 0 ? { templates } : {}),
    ...(fasts.length > 0 ? { fasts } : {}),
    ...(deletions.length > 0 ? { deletions } : {}),
  };
}

/**
 * Adds what is to be remembered about deleted records, and forgets it if one comes back. Such an
 * event gets the time of now, because another device may have learned of the deletion already.
 */
export function withDeletions(
  data: PersonalData,
  change: PersonalChange,
  now: string,
): PersonalChange {
  const { events, categories, tasks, lists, phrases, templates, fasts, deletions } = change;
  const changes = [events, categories, tasks, lists, phrases, templates, fasts];
  const removed = changes.flatMap((records) => records?.remove ?? []);
  const stored = changes.flatMap((records) => (records?.put ?? []).map(({ id }) => id));
  const given = new Set(deletions?.put?.map(({ id }) => id));
  const put = [
    ...(deletions?.put ?? []),
    ...removed.filter((id) => !given.has(id)).map((id) => ({ id, deletedAt: now })),
  ];
  const gone = new Set(put.map(({ id }) => id));
  const remove = [...(deletions?.remove ?? []), ...stored].filter((id) => !gone.has(id));
  const deletedAt = new Map(data.deletions?.map((deletion) => [deletion.id, deletion.deletedAt]));
  const back = <T extends { readonly id: string; readonly updatedAt: string }>(record: T): T =>
    record.updatedAt <= (deletedAt.get(record.id) ?? '') ? { ...record, updatedAt: now } : record;
  return {
    ...change,
    ...(events?.put ? { events: { ...events, put: events.put.map(back) } } : {}),
    ...(tasks?.put ? { tasks: { ...tasks, put: tasks.put.map(back) } } : {}),
    ...(lists?.put ? { lists: { ...lists, put: lists.put.map(back) } } : {}),
    ...(phrases?.put ? { phrases: { ...phrases, put: phrases.put.map(back) } } : {}),
    ...(templates?.put ? { templates: { ...templates, put: templates.put.map(back) } } : {}),
    ...(fasts?.put ? { fasts: { ...fasts, put: fasts.put.map(back) } } : {}),
    deletions: { put, remove },
  };
}

function invertRecords<T extends { readonly id: string }>(
  records: readonly T[],
  { put = [], remove = [] }: RecordChange<T> = {},
): RecordChange<T> {
  const touched = new Set([...remove, ...put.map(({ id }) => id)]);
  const before = records.filter(({ id }) => touched.has(id));
  const existing = new Set(before.map(({ id }) => id));
  return { put: before, remove: put.map(({ id }) => id).filter((id) => !existing.has(id)) };
}

/** The change that restores the given data after the change was applied to it. */
export const invertChange = (data: PersonalData, change: PersonalChange): PersonalChange => ({
  events: invertRecords(data.events, change.events),
  categories: invertRecords(data.categories, change.categories),
  ...(change.tasks ? { tasks: invertRecords(data.tasks ?? [], change.tasks) } : {}),
  ...(change.lists ? { lists: invertRecords(data.lists ?? [], change.lists) } : {}),
  ...(change.phrases ? { phrases: invertRecords(data.phrases ?? [], change.phrases) } : {}),
  ...(change.templates ? { templates: invertRecords(data.templates ?? [], change.templates) } : {}),
  ...(change.fasts ? { fasts: invertRecords(data.fasts ?? [], change.fasts) } : {}),
  ...(change.deletions ? { deletions: invertRecords(data.deletions ?? [], change.deletions) } : {}),
});
