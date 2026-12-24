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
];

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
