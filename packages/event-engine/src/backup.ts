import type { CalendarEngine } from '@rojan/calendar-core';
import type { PersonalChange } from './repository';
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
import {
  checkCategory,
  checkDeletion,
  checkEvent,
  checkFast,
  checkTask,
  checkTaskList,
  checkTemplate,
} from './validation';

export const BACKUP_FORMAT = 'rojan-backup';
/**
 * Raise this when an older app could misread a new backup. 2: several weekdays, reminders. 3: persons.
 * 4: encrypted with a password. The app encrypts and decrypts; this package only sees what is inside.
 * 5: the first Monday of a month. 6: tasks. 7: tasks that repeat, templates. 8: fasts.
 */
export const SCHEMA_VERSION = 8;
/** A file with a password; what is inside has a version of its own. */
export const ENCRYPTED_VERSION = 4;
/** Older apps can still read a backup without anything that is new. */
const versionFor = ({ events, tasks, lists, phrases, templates, fasts }: PersonalData): number =>
  fasts?.length
    ? 8
    : templates?.length || tasks?.some(({ recurrence }) => recurrence)
      ? 7
      : tasks?.length || lists?.length || phrases?.length
        ? 6
        : events.some(({ recurrence }) => recurrence?.position)
          ? 5
          : events.some(({ person }) => person)
            ? 3
            : 2;

export interface Backup {
  readonly createdAt: string;
  readonly data: PersonalData;
  /** Settings of the app; this package does not know their shape. */
  readonly settings?: unknown;
}

export type BackupProblem = 'not-a-backup' | 'newer-version' | 'invalid-entry';

export const writeBackup = ({ createdAt, data, settings }: Backup): string =>
  `${JSON.stringify({ format: BACKUP_FORMAT, schemaVersion: versionFor(data), createdAt, ...data, settings }, null, 2)}\n`;

/** Reads a backup completely or not at all: one invalid entry rejects the file. */
export function readBackup(
  engine: CalendarEngine,
  text: string,
): { readonly backup: Backup } | { readonly problem: BackupProblem } {
  let file: Record<string, unknown> | null;
  try {
    file = JSON.parse(text) as Record<string, unknown> | null;
  } catch {
    return { problem: 'not-a-backup' };
  }
  if (typeof file !== 'object' || file?.format !== BACKUP_FORMAT)
    return { problem: 'not-a-backup' };
  const { schemaVersion, createdAt, settings } = file;
  if (typeof schemaVersion !== 'number' || typeof createdAt !== 'string') {
    return { problem: 'not-a-backup' };
  }
  if (schemaVersion > SCHEMA_VERSION) return { problem: 'newer-version' };
  if (
    Number.isNaN(Date.parse(createdAt)) ||
    !Array.isArray(file.events) ||
    !Array.isArray(file.categories)
  ) {
    return { problem: 'not-a-backup' };
  }

  const events: PersonalEvent[] = [];
  const categories: Category[] = [];
  for (const entry of file.events) {
    const checked = checkEvent(engine, entry);
    if ('problem' in checked) return { problem: 'invalid-entry' };
    events.push(checked.value);
  }
  for (const entry of file.categories) {
    const checked = checkCategory(entry);
    if ('problem' in checked) return { problem: 'invalid-entry' };
    categories.push(checked.value);
  }
  // Older backups have none of these.
  for (const list of [
    file.tasks,
    file.lists,
    file.phrases,
    file.templates,
    file.fasts,
    file.deletions,
  ]) {
    if (list !== undefined && !Array.isArray(list)) return { problem: 'invalid-entry' };
  }
  const tasks: Task[] = [];
  for (const entry of (file.tasks as unknown[] | undefined) ?? []) {
    const checked = checkTask(engine, entry);
    if ('problem' in checked) return { problem: 'invalid-entry' };
    tasks.push(checked.value);
  }
  const lists: TaskList[] = [];
  for (const entry of (file.lists as unknown[] | undefined) ?? []) {
    const checked = checkTaskList(entry);
    if ('problem' in checked) return { problem: 'invalid-entry' };
    lists.push(checked.value);
  }
  const phrases: Phrase[] = [];
  for (const entry of (file.phrases as unknown[] | undefined) ?? []) {
    const checked = checkTaskList(entry);
    if ('problem' in checked) return { problem: 'invalid-entry' };
    phrases.push(checked.value);
  }
  const templates: Template[] = [];
  for (const entry of (file.templates as unknown[] | undefined) ?? []) {
    const checked = checkTemplate(entry);
    if ('problem' in checked) return { problem: 'invalid-entry' };
    templates.push(checked.value);
  }
  const fasts: FastRecord[] = [];
  for (const entry of (file.fasts as unknown[] | undefined) ?? []) {
    const checked = checkFast(engine, entry);
    if ('problem' in checked) return { problem: 'invalid-entry' };
    fasts.push(checked.value);
  }
  const deletions: Deletion[] = [];
  for (const entry of (file.deletions as unknown[] | undefined) ?? []) {
    const checked = checkDeletion(entry);
    if ('problem' in checked) return { problem: 'invalid-entry' };
    deletions.push(checked.value);
  }
  for (const list of [events, categories, tasks, lists, phrases, templates, fasts, deletions]) {
    if (new Set(list.map(({ id }) => id)).size !== list.length) return { problem: 'invalid-entry' };
  }
  const data = {
    events,
    categories,
    ...(tasks.length > 0 ? { tasks } : {}),
    ...(lists.length > 0 ? { lists } : {}),
    ...(phrases.length > 0 ? { phrases } : {}),
    ...(templates.length > 0 ? { templates } : {}),
    ...(fasts.length > 0 ? { fasts } : {}),
    ...(deletions.length > 0 ? { deletions } : {}),
  };
  return { backup: { createdAt, data, settings } };
}

/**
 * Both are for a backup of this device; for the data of another one, see exchange.ts. "merge" never deletes, and keeps the newer version of an event. "replace" restores exactly.
 */
export type RestoreMode = 'merge' | 'replace';

export function restoreChange(
  current: PersonalData,
  backup: PersonalData,
  mode: RestoreMode,
): Required<Omit<PersonalChange, 'deletions'>> {
  type Dated = { readonly id: string; readonly updatedAt: string };
  const dated = <T extends Dated>(own: readonly T[] = [], other: readonly T[] = []) => {
    const known = new Map(own.map((record) => [record.id, record]));
    if (mode === 'merge') {
      return { put: other.filter((r) => r.updatedAt > (known.get(r.id)?.updatedAt ?? '')) };
    }
    return {
      put: other.filter((r) => differs(known.get(r.id), r)),
      remove: missing(own, other),
    };
  };
  const events = new Map(current.events.map((event) => [event.id, event]));
  const categories = new Map(current.categories.map((category) => [category.id, category]));
  const differs = (a: object | undefined, b: object): boolean =>
    // Checked records have their fields in a fixed order.
    JSON.stringify(a) !== JSON.stringify(b);
  const missing = <T extends { id: string }>(from: readonly T[], kept: readonly T[]): string[] => {
    const ids = new Set(kept.map(({ id }) => id));
    return from.map(({ id }) => id).filter((id) => !ids.has(id));
  };

  if (mode === 'replace') {
    return {
      events: {
        put: backup.events.filter((event) => differs(events.get(event.id), event)),
        remove: missing(current.events, backup.events),
      },
      categories: {
        put: backup.categories.filter((category) => differs(categories.get(category.id), category)),
        remove: missing(current.categories, backup.categories),
      },
      tasks: dated(current.tasks, backup.tasks),
      lists: dated(current.lists, backup.lists),
      phrases: dated(current.phrases, backup.phrases),
      templates: dated(current.templates, backup.templates),
      fasts: dated(current.fasts, backup.fasts),
    };
  }
  return {
    events: {
      put: backup.events.filter((event) => {
        const existing = events.get(event.id);
        return !existing || event.updatedAt > existing.updatedAt;
      }),
    },
    categories: { put: backup.categories.filter(({ id }) => !categories.has(id)) },
    tasks: dated(current.tasks, backup.tasks),
    lists: dated(current.lists, backup.lists),
    phrases: dated(current.phrases, backup.phrases),
    templates: dated(current.templates, backup.templates),
    fasts: dated(current.fasts, backup.fasts),
  };
}
