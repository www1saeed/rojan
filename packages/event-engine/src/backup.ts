import type { CalendarEngine } from '@rojan/calendar-core';
import type { PersonalChange } from './repository';
import type { Category, Deletion, PersonalData, PersonalEvent } from './types';
import { checkCategory, checkDeletion, checkEvent } from './validation';

export const BACKUP_FORMAT = 'rojan-backup';
/**
 * Raise this when an older app could misread a new backup. 2: several weekdays, reminders. 3: persons.
 * 4: encrypted with a password. The app encrypts and decrypts; this package only sees what is inside.
 * 5: the first Monday of a month.
 */
export const SCHEMA_VERSION = 5;
/** A file with a password; what is inside has a version of its own. */
export const ENCRYPTED_VERSION = 4;
/** Older apps can still read a backup without anything that is new. */
const versionFor = ({ events }: PersonalData): number =>
  events.some(({ recurrence }) => recurrence?.position)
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
  const deletions: Deletion[] = [];
  // Older backups have none.
  if (file.deletions !== undefined && !Array.isArray(file.deletions)) {
    return { problem: 'invalid-entry' };
  }
  for (const entry of (file.deletions as unknown[] | undefined) ?? []) {
    const checked = checkDeletion(entry);
    if ('problem' in checked) return { problem: 'invalid-entry' };
    deletions.push(checked.value);
  }
  for (const list of [events, categories, deletions]) {
    if (new Set(list.map(({ id }) => id)).size !== list.length) return { problem: 'invalid-entry' };
  }
  const data = { events, categories, ...(deletions.length > 0 ? { deletions } : {}) };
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
): Required<Pick<PersonalChange, 'events' | 'categories'>> {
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
  };
}
