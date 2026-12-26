import type { CalendarEngine } from '@rojan/calendar-core';
import type { PersonalChange, PersonalDataRepository } from '@rojan/event-engine';
import { checkRecords, TABLES } from './records';
import { planClaim, type OpenReminder, type ReminderLog } from './reminder-log';

/** A statement with a text for every question mark. */
export interface Statement {
  readonly sql: string;
  readonly values: readonly string[];
}

/** What the app needs of SQLite. In the Android app, DatabasePlugin.java does it. */
export interface SqlDatabase {
  /** Entry n of the upgrades leads from version n to n + 1; a failing one changes nothing. */
  open(options: { name: string; upgrades: readonly (readonly string[])[] }): Promise<void>;
  /** Runs all statements or none. */
  write(options: { statements: readonly Statement[] }): Promise<void>;
  /** The first column of every row. */
  read(options: { sql: string }): Promise<{ rows: string[] }>;
}

/** Never change a published step; append a new one. Records are JSON, as in a backup. */
export const SQL_UPGRADES: readonly (readonly string[])[] = [
  [
    'CREATE TABLE events (id TEXT PRIMARY KEY NOT NULL, record TEXT NOT NULL)',
    'CREATE TABLE categories (id TEXT PRIMARY KEY NOT NULL, record TEXT NOT NULL)',
    // Reminders the user has not dismissed yet, and other state that belongs to this device only.
    'CREATE TABLE reminders (id TEXT PRIMARY KEY NOT NULL, record TEXT NOT NULL)',
    'CREATE TABLE device (id TEXT PRIMARY KEY NOT NULL, record TEXT NOT NULL)',
  ],
  // What was deleted, for other devices.
  ['CREATE TABLE deletions (id TEXT PRIMARY KEY NOT NULL, record TEXT NOT NULL)'],
  [
    'CREATE TABLE tasks (id TEXT PRIMARY KEY NOT NULL, record TEXT NOT NULL)',
    'CREATE TABLE lists (id TEXT PRIMARY KEY NOT NULL, record TEXT NOT NULL)',
  ],
  ['CREATE TABLE phrases (id TEXT PRIMARY KEY NOT NULL, record TEXT NOT NULL)'],
  ['CREATE TABLE templates (id TEXT PRIMARY KEY NOT NULL, record TEXT NOT NULL)'],
  ['CREATE TABLE fasts (id TEXT PRIMARY KEY NOT NULL, record TEXT NOT NULL)'],
];

type Table = keyof PersonalChange | 'reminders' | 'device';
const put = (table: Table, id: string, record: unknown): Statement => ({
  sql: `INSERT OR REPLACE INTO ${table} (id, record) VALUES (?, ?)`,
  values: [id, JSON.stringify(record)],
});
const remove = (table: Table, id: string): Statement => ({
  sql: `DELETE FROM ${table} WHERE id = ?`,
  values: [id],
});

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    // Not a record; the check that follows counts it as unreadable.
    return undefined;
  }
}

/** The database behind both repositories, opened on first use. */
function lazy(database: SqlDatabase, name: string) {
  let opened: Promise<void> | undefined;
  const ready = () =>
    (opened ??= database.open({ name, upgrades: SQL_UPGRADES }).catch((error: unknown) => {
      opened = undefined;
      throw error;
    }));
  return {
    async write(statements: readonly Statement[]) {
      await ready();
      if (statements.length > 0) await database.write({ statements });
    },
    async read(table: Table) {
      await ready();
      const { rows } = await database.read({ sql: `SELECT record FROM ${table} ORDER BY id` });
      return rows.map(parse);
    },
  };
}

export function createSqliteRepository(
  engine: CalendarEngine,
  database: SqlDatabase,
  name: string,
): PersonalDataRepository {
  const { read, write } = lazy(database, name);
  return {
    load: async () =>
      checkRecords(engine, {
        events: await read('events'),
        categories: await read('categories'),
        tasks: await read('tasks'),
        lists: await read('lists'),
        phrases: await read('phrases'),
        templates: await read('templates'),
        fasts: await read('fasts'),
        deletions: await read('deletions'),
      }),
    async apply(change) {
      await write(
        TABLES.flatMap((table) => [
          ...(change[table]?.remove ?? []).map((id) => remove(table, id)),
          ...(change[table]?.put ?? []).map((record) => put(table, record.id, record)),
        ]),
      );
    },
    // Only one window has the database open, so nobody else can change it.
    subscribe: () => () => undefined,
  };
}

export function createSqliteReminderLog(database: SqlDatabase, name: string): ReminderLog {
  const { read, write } = lazy(database, name);
  const listeners = new Set<() => void>();
  const changed = () => {
    for (const listener of listeners) listener();
  };
  // One after the other, because a claim reads before it writes.
  let queue: Promise<unknown> = Promise.resolve();
  const enqueue = <T>(task: () => Promise<T>): Promise<T> => {
    const result = queue.then(task);
    queue = result.catch(() => undefined);
    return result;
  };
  const open = async () =>
    ((await read('reminders')) as (OpenReminder | undefined)[]).filter((r) => r !== undefined);

  return {
    claim: (now, find) =>
      enqueue(async () => {
        const [until] = (await read('device')) as (number | undefined)[];
        const { due, expired } = planClaim(await open(), until, now, find);
        await write([
          put('device', 'remindedUntil', now),
          ...expired.map((id) => remove('reminders', id)),
          ...due.map((reminder) => put('reminders', reminder.eventId, reminder)),
        ]);
        if (due.length > 0 || expired.length > 0) changed();
        return due;
      }),
    open,
    dismiss: (eventIds) =>
      enqueue(async () => {
        await write(eventIds.map((id) => remove('reminders', id)));
        changed();
      }),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
