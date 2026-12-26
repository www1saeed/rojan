import type { CalendarEngine } from '@rojan/calendar-core';
import type { PersonalDataRepository } from '@rojan/event-engine';
import { lazyDatabase } from './database';
import { checkRecords } from './records';

const TABLES = ['events', 'categories', 'deletions'] as const;

export function createIndexedDbRepository(
  engine: CalendarEngine,
  name: string,
  database = lazyDatabase(name),
): PersonalDataRepository {
  const channel = new BroadcastChannel(`${name}.changes`);

  return {
    async load() {
      const transaction = (await database()).transaction(TABLES);
      const [events, categories, deletions] = await Promise.all([
        transaction.objectStore('events').getAll(),
        transaction.objectStore('categories').getAll(),
        transaction.objectStore('deletions').getAll(),
      ]);
      return checkRecords(engine, events, categories, deletions);
    },

    async apply(change) {
      const transaction = (await database()).transaction(TABLES, 'readwrite');
      // Wait for the transaction, not only for the requests: only then is the data stored.
      const done = transaction.done;
      try {
        for (const name of TABLES) {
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
