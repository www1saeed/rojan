import type { CalendarEngine } from '@rojan/calendar-core';
import {
  checkCategory,
  checkEvent,
  type Checked,
  type PersonalDataRepository,
} from '@rojan/event-engine';
import type { IDBPDatabase } from 'idb';
import { openDatabase } from './database';

export function createIndexedDbRepository(
  engine: CalendarEngine,
  name = 'rojan',
): PersonalDataRepository {
  let opened: Promise<IDBPDatabase> | undefined;
  const database = (): Promise<IDBPDatabase> => {
    opened ??= openDatabase(name).then(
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
  const channel = new BroadcastChannel(`${name}.changes`);

  return {
    async load() {
      const transaction = (await database()).transaction(['events', 'categories']);
      const [events, categories] = await Promise.all([
        transaction.objectStore('events').getAll(),
        transaction.objectStore('categories').getAll(),
      ]);
      const valid = <T>(records: Checked<T>[]): T[] =>
        records.flatMap((record) => ('value' in record ? [record.value] : []));
      const data = {
        events: valid(events.map((record) => checkEvent(engine, record))),
        categories: valid(categories.map(checkCategory)),
      };
      const total = events.length + categories.length;
      return { data, unreadable: total - data.events.length - data.categories.length };
    },

    async apply(change) {
      const transaction = (await database()).transaction(['events', 'categories'], 'readwrite');
      // Wait for the transaction, not only for the requests: only then is the data stored.
      const done = transaction.done;
      try {
        for (const name of ['events', 'categories'] as const) {
          const store = transaction.objectStore(name);
          for (const id of change[name]?.remove ?? []) void store.delete(id).catch(() => undefined);
          for (const record of change[name]?.put ?? []) {
            void store.put(record).catch(() => undefined);
          }
        }
      } catch (error) {
        done.catch(() => undefined);
        transaction.abort();
        throw error;
      }
      await done;
      channel.postMessage(null);
    },

    subscribe(listener) {
      channel.addEventListener('message', listener);
      return () => channel.removeEventListener('message', listener);
    },
  };
}
