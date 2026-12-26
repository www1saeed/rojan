import { openDB, type IDBPDatabase, type IDBPTransaction } from 'idb';

type Upgrade = (
  database: IDBPDatabase,
  transaction: IDBPTransaction<unknown, string[], 'versionchange'>,
) => void | Promise<void>;

/**
 * Step n leads from version n to n + 1. Never change a published step; append a new one. All steps
 * run in one transaction, so a failing step leaves the database at its old version.
 */
export const UPGRADES: readonly Upgrade[] = [
  (database) => {
    database.createObjectStore('events', { keyPath: 'id' });
    database.createObjectStore('categories', { keyPath: 'id' });
  },
  (database) => {
    // Reminders the user has not dismissed yet, and other state that belongs to this device only.
    database.createObjectStore('reminders', { keyPath: 'eventId' });
    database.createObjectStore('device');
  },
  (database) => {
    // What was deleted, for other devices.
    database.createObjectStore('deletions', { keyPath: 'id' });
  },
  (database) => {
    database.createObjectStore('tasks', { keyPath: 'id' });
    database.createObjectStore('lists', { keyPath: 'id' });
  },
  (database) => {
    database.createObjectStore('phrases', { keyPath: 'id' });
  },
  (database) => {
    database.createObjectStore('templates', { keyPath: 'id' });
  },
  (database) => {
    database.createObjectStore('fasts', { keyPath: 'id' });
  },
];

/** Opens the database on first use and hands the same connection to everyone who asks. */
export function lazyDatabase(
  name: string,
  upgrades: readonly Upgrade[] = UPGRADES,
): () => Promise<IDBPDatabase> {
  let opened: Promise<IDBPDatabase> | undefined;
  return () => {
    opened ??= openDatabase(name, upgrades).then(
      (db) => {
        // Open again on next use if the browser or another tab closed the connection.
        db.addEventListener('close', () => (opened = undefined));
        return db;
      },
      (error: unknown) => {
        opened = undefined;
        throw error;
      },
    );
    return opened;
  };
}

export function openDatabase(
  name: string,
  upgrades: readonly Upgrade[] = UPGRADES,
): Promise<IDBPDatabase> {
  return openDB(name, upgrades.length, {
    async upgrade(database, from, _to, transaction) {
      try {
        for (const upgrade of upgrades.slice(from)) await upgrade(database, transaction);
      } catch {
        // Aborting restores the old version and makes openDB reject.
        transaction.done.catch(() => undefined);
        transaction.abort();
      }
    },
    // A newer version of the app in another tab wants to upgrade; do not stand in its way.
    blocking: (_current, _blocked, event) => (event.target as IDBDatabase).close(),
  });
}
