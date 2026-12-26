import type { PersonalChange } from './repository';
import type { Category, Deletion, PersonalData, PersonalEvent } from './types';

export type Choice = 'mine' | 'theirs';

/** An event of which the two devices know something different. */
export interface Difference {
  readonly id: string;
  /** Missing on the side on which the event was deleted. */
  readonly mine?: PersonalEvent;
  readonly theirs?: PersonalEvent;
  /** When it was deleted on one of the sides. */
  readonly deletedAt?: string;
  /** What happened later, and is chosen unless the user decides otherwise. */
  readonly later: Choice;
}

export interface Comparison {
  readonly added: readonly PersonalEvent[];
  readonly differences: readonly Difference[];
  /** The number of events that are only in the file because they were deleted here afterwards. */
  readonly stayDeleted: number;
}

const byId = <T extends { readonly id: string }>(records: readonly T[] = []): Map<string, T> =>
  new Map(records.map((record) => [record.id, record]));
/** Checked records have their fields in a fixed order. */
const content = (event: PersonalEvent): string =>
  JSON.stringify({ ...event, createdAt: '', updatedAt: '' });

/**
 * Compares the data of this device with the data of another one. Nobody can tell from two versions
 * whether one of them was made without knowing the other, so every difference is named.
 */
export function compareData(mine: PersonalData, theirs: PersonalData): Comparison {
  const events = byId(mine.events);
  const deletions = byId(mine.deletions);
  const added: PersonalEvent[] = [];
  const differences: Difference[] = [];
  let stayDeleted = 0;
  for (const event of theirs.events) {
    const { id } = event;
    const own = events.get(id);
    const deletion = deletions.get(id);
    if (own) {
      if (content(own) === content(event)) continue;
      const later = event.updatedAt > own.updatedAt ? 'theirs' : 'mine';
      differences.push({ id, mine: own, theirs: event, later });
    } else if (!deletion) added.push(event);
    else if (event.updatedAt > deletion.deletedAt) {
      differences.push({ id, theirs: event, deletedAt: deletion.deletedAt, later: 'theirs' });
    } else stayDeleted += 1;
  }
  const present = byId(theirs.events);
  for (const { id, deletedAt } of theirs.deletions ?? []) {
    const own = events.get(id);
    if (!own || present.has(id)) continue;
    const later = own.updatedAt > deletedAt ? 'mine' : 'theirs';
    differences.push({ id, mine: own, deletedAt, later });
  }
  return { added, differences, stayDeleted };
}

/** Tasks change often and matter less, so the later version counts and nobody is asked. */
function newer<T extends { readonly id: string; readonly updatedAt: string }>(
  mine: readonly T[] = [],
  theirs: readonly T[] = [],
  myDeletions: ReadonlyMap<string, Deletion>,
  theirDeletions: ReadonlyMap<string, Deletion>,
): { put: T[]; remove: string[] } {
  const own = byId(mine);
  const present = byId(theirs);
  return {
    put: theirs.filter(
      ({ id, updatedAt }) =>
        updatedAt > (own.get(id)?.updatedAt ?? myDeletions.get(id)?.deletedAt ?? ''),
    ),
    remove: mine
      .filter(
        ({ id, updatedAt }) =>
          !present.has(id) && (theirDeletions.get(id)?.deletedAt ?? '') > updatedAt,
      )
      .map(({ id }) => id),
  };
}

/** What an exchange does to everything but events and categories. */
export function exchangeTasks(mine: PersonalData, theirs: PersonalData) {
  const deletions = [byId(mine.deletions), byId(theirs.deletions)] as const;
  return {
    tasks: newer(mine.tasks, theirs.tasks, ...deletions),
    lists: newer(mine.lists, theirs.lists, ...deletions),
    phrases: newer(mine.phrases, theirs.phrases, ...deletions),
    templates: newer(mine.templates, theirs.templates, ...deletions),
    fasts: newer(mine.fasts, theirs.fasts, ...deletions),
  };
}

/**
 * The change that brings this device to the common state. A choice against the later version gets the
 * time of now, so that the other device follows it at the next exchange.
 */
export function exchangeChange(
  mine: PersonalData,
  theirs: PersonalData,
  choices: ReadonlyMap<string, Choice>,
  now: string,
): Required<PersonalChange> {
  const { added, differences } = compareData(mine, theirs);
  const put = [...added];
  const remove: string[] = [];
  const deletions = new Map<string, Deletion>();
  const own = byId(mine.deletions);
  for (const { id, ...difference } of differences) {
    const choice = choices.get(id) ?? difference.later;
    const event = difference[choice];
    const isLater = choice === difference.later;
    if (!event) {
      const deletedAt = isLater ? difference.deletedAt! : now;
      if (choice === 'theirs') remove.push(id);
      deletions.set(id, { id, deletedAt });
    } else if (choice === 'theirs' || !isLater) {
      put.push(isLater ? event : { ...event, updatedAt: now });
    }
  }

  // Categories have no time: a deletion counts, unless an event still needs the category.
  const gone = new Set(remove);
  const changed = byId(put);
  const events = [...mine.events.filter(({ id }) => !gone.has(id) && !changed.has(id)), ...put];
  const needed = new Set(events.map(({ categoryId }) => categoryId));
  const existing = byId(mine.categories);
  const theirDeletions = byId(theirs.deletions);
  const lost = ({ id }: Category): boolean => theirDeletions.has(id) && !needed.has(id);
  const newCategories = theirs.categories.filter(
    ({ id }) => !existing.has(id) && (!own.has(id) || needed.has(id)),
  );
  const lostCategories = mine.categories.filter(lost).map(({ id }) => id);

  // Both devices remember all deletions, so that a third one learns of them, too.
  const { tasks, lists, phrases, templates, fasts } = exchangeTasks(mine, theirs);
  const lostTasks = new Set([
    ...tasks.remove,
    ...lists.remove,
    ...phrases.remove,
    ...templates.remove,
    ...fasts.remove,
  ]);
  const withTasks = [
    ...(mine.tasks ?? []),
    ...(mine.lists ?? []),
    ...(mine.phrases ?? []),
    ...(mine.templates ?? []),
    ...(mine.fasts ?? []),
    ...tasks.put,
    ...lists.put,
    ...phrases.put,
    ...templates.put,
    ...fasts.put,
  ];
  const kept = new Set(
    [
      ...events,
      ...mine.categories,
      ...newCategories,
      ...withTasks.filter(({ id }) => !lostTasks.has(id)),
    ].map(({ id }) => id),
  );
  for (const deletion of theirs.deletions ?? []) {
    const { id, deletedAt } = deletion;
    if (deletions.has(id) || (kept.has(id) && !lostCategories.includes(id))) continue;
    if (deletedAt > (own.get(id)?.deletedAt ?? '')) deletions.set(id, deletion);
  }
  return {
    events: { put, remove },
    categories: { put: newCategories, remove: lostCategories },
    tasks,
    lists,
    phrases,
    templates,
    fasts,
    deletions: { put: [...deletions.values()], remove: [] },
  };
}
