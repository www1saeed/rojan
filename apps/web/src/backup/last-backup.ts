import type { PersonalData } from '@rojan/event-engine';
import type { BackupsThere } from '../platform/types';

const KEY = 'rojan.backup';
const DAY = 86_400_000;

/** Belongs to this device, so it is not part of the settings, which move to others. */
export interface LastBackup {
  /** Milliseconds since 1970, of any backup. */
  readonly at?: number;
  /** The user does not want to be asked before. */
  readonly quietUntil?: number;
  /** Where backups are written without asking; empty if the folder has no name. */
  readonly folder?: string;
  /** Tells the files of two devices apart that share a folder. */
  readonly device?: string;
  /** The files that were written to the end. A phone can stop an app in between. */
  readonly files?: readonly string[];
  /** What the last automatic backup contained. */
  readonly print?: number;
  /** The last automatic backup did not work. */
  readonly failed?: boolean;
}

type Memory = Pick<Storage, 'getItem' | 'setItem'>;

export function createLastBackup(storage: () => Memory) {
  const listeners = new Set<() => void>();
  let state: LastBackup | undefined;
  const read = (): LastBackup => {
    try {
      const stored: unknown = JSON.parse(storage().getItem(KEY) ?? '{}');
      return typeof stored === 'object' && stored !== null ? stored : {};
    } catch {
      return {};
    }
  };
  const tell = () => listeners.forEach((listener) => listener());
  return {
    get: (): LastBackup => (state ??= read()),
    /** A value of undefined removes the entry. */
    set(change: { readonly [Key in keyof LastBackup]?: LastBackup[Key] | undefined }) {
      state = JSON.parse(JSON.stringify({ ...read(), ...change })) as LastBackup;
      try {
        storage().setItem(KEY, JSON.stringify(state));
      } catch {
        // Without space, it is known until the app closes.
      }
      tell();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      const other = (event: StorageEvent) => {
        if (event.key !== KEY) return;
        state = undefined;
        listener();
      };
      window.addEventListener('storage', other);
      return () => {
        listeners.delete(listener);
        window.removeEventListener('storage', other);
      };
    },
  };
}

export const lastBackup = createLastBackup(() => localStorage);

const dated = ({ events, tasks = [], lists = [], templates = [], fasts = [] }: PersonalData) => [
  ...events,
  ...tasks,
  ...lists,
  ...templates,
  ...fasts,
];

/** How many entries were added, changed or deleted since then. */
export const changedSince = (data: PersonalData, at: number): number =>
  dated(data).filter(({ updatedAt }) => Date.parse(updatedAt) > at).length +
  (data.deletions ?? []).filter(({ deletedAt }) => Date.parse(deletedAt) > at).length;

/** Whether to suggest a backup: a good deal would be lost, and the last one is long ago. */
export function wantsBackup(data: PersonalData, last: LastBackup, now: number): boolean {
  if (now < (last.quietUntil ?? 0)) return false;
  const since = last.at ?? Math.min(...dated(data).map(({ createdAt }) => Date.parse(createdAt)));
  const patience = last.at === undefined ? 14 : 30;
  return now - since > patience * DAY && changedSince(data, last.at ?? 0) >= 10;
}

/** The same for the same data in any order. */
export function printOf(data: PersonalData, settings: object): number {
  let sum = 0;
  const all = { ...data, settings: Object.entries(settings) };
  for (const [kind, records] of Object.entries(all) as [string, readonly unknown[]][]) {
    for (const record of records) {
      let hash = 5381;
      for (const char of kind + JSON.stringify(record)) {
        hash = (Math.imul(hash, 33) ^ char.codePointAt(0)!) >>> 0;
      }
      sum = (sum + hash) >>> 0;
    }
  }
  return sum;
}

export const isEmpty = (data: PersonalData): boolean =>
  dated(data).length === 0 && data.categories.length === 0;

/** Starts with the time in UTC, so that the names have the order of the files. */
export const nameFor = (device: string, now: number): string =>
  `rojan-auto-${device}-${new Date(now).toISOString().slice(0, 19).replaceAll(':', '-')}.json`;

const KEPT_DAYS = 7;

/**
 * Which files of this device can go: all but the last one of each of the last seven days with a
 * backup, and those that are not complete. Without the new file in the folder, nothing goes.
 */
export function outdated(
  { names, written }: BackupsThere,
  { device, files }: { device: string; files: readonly string[] },
): string[] {
  if (!names.includes(written)) return [];
  const start = `rojan-auto-${device}-`;
  const own = names.filter((name) => name.startsWith(start) && name !== written).sort();
  const dayOf = (name: string) => name.slice(start.length, start.length + 10);
  const days = new Map([[dayOf(written), written]]);
  for (const name of [...own].reverse()) {
    if (files.includes(name) && !days.has(dayOf(name))) days.set(dayOf(name), name);
  }
  const older = [...days.values()].filter((name) => name !== written).sort();
  const kept = new Set(older.slice(-(KEPT_DAYS - 1)));
  return own.filter((name) => !kept.has(name));
}
