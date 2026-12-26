import type { CalendarEngine } from '@rojan/calendar-core';
import type { PersonalDataRepository } from '@rojan/event-engine';
import { lazyDatabase } from './database';
import { checkRecords, TABLES } from './records';

export function createIndexedDbRepository(
  engine: CalendarEngine,
  name: string,
  database = lazyDatabase(name),
): PersonalDataRepository {
  const channel = new BroadcastChannel(`${name}.changes`);

  return {
    async load() {
      const transaction = (await database()).transaction(TABLES);
      const all = (name: (typeof TABLES)[number]) =>
        transaction.objectStore(name).getAll() as Promise<unknown[]>;
      const [events, categories, tasks, lists, phrases, templates, fasts, deletions] =
        await Promise.all([
          all('events'),
          all('categories'),
          all('tasks'),
          all('lists'),
          all('phrases'),
          all('templates'),
          all('fasts'),
          all('deletions'),
        ]);
      return checkRecords(engine, {
        events,
        categories,
        tasks,
        lists,
        phrases,
        templates,
        fasts,
        deletions,
      });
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
