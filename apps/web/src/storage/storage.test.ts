import 'fake-indexeddb/auto';
import { createCalendarEngine } from '@rojan/calendar-core';
import type { PersonalDataRepository, PersonalEvent } from '@rojan/event-engine';
import { beforeEach, describe, expect, it } from 'vitest';
import { openDatabase, UPGRADES } from './database';
import { createIndexedDbRepository } from './indexed-db-repository';
import { createPersonalStore } from './personal-store';
import { createReminderLog } from './reminder-log';
import { createSqliteReminderLog, createSqliteRepository, SQL_UPGRADES } from './sqlite';
import { createNodeDatabases } from './sqlite.testing';

const engine = createCalendarEngine();
const event = (id: string, title = id): PersonalEvent => ({
  id,
  title,
  startDate: '2026-12-24',
  endDate: '2026-12-24',
  createdAt: '2026-12-24T00:00:00.000Z',
  updatedAt: '2026-12-24T00:00:00.000Z',
});
let name: string;
let nodeDatabase: ReturnType<typeof createNodeDatabases>;
let counter = 0;
beforeEach(() => {
  name = `test-${(counter += 1)}`;
  nodeDatabase = createNodeDatabases();
});

/** Both kinds of storage behave the same, except for what only several tabs can do. */
const BACKENDS = {
  IndexedDB: {
    repository: () => createIndexedDbRepository(engine, name),
    log: () => createReminderLog(name),
    async addBroken(id: string) {
      const database = await openDatabase(name);
      await database.put('events', { id, title: 7 });
      database.close();
    },
    async countEvents() {
      const database = await openDatabase(name);
      const count = await database.count('events');
      database.close();
      return count;
    },
  },
  SQLite: {
    repository: () => createSqliteRepository(engine, nodeDatabase(), name),
    log: () => createSqliteReminderLog(nodeDatabase(), name),
    addBroken: (id: string) =>
      nodeDatabase().write({
        statements: [
          { sql: 'INSERT INTO events VALUES (?, ?)', values: [id, '{"title":7}'] },
          { sql: 'INSERT INTO events VALUES (?, ?)', values: [`${id}2`, 'not JSON'] },
        ],
      }),
    countEvents: async () =>
      (await nodeDatabase().read({ sql: 'SELECT id FROM events' })).rows.length,
  },
};

describe.each(Object.entries(BACKENDS))('repository in %s', (backend, storage) => {
  it('stores data across connections', async () => {
    const category = { id: 'c', name: 'Family', color: 'green' } as const;
    await storage.repository().apply({
      events: { put: [event('a'), event('b')] },
      categories: { put: [category] },
    });
    const second = storage.repository();
    await second.apply({ events: { put: [event('a', 'new')], remove: ['b'] } });
    expect(await storage.repository().load()).toEqual({
      data: { events: [event('a', 'new')], categories: [category] },
      unreadable: 0,
    });
  });

  it('remembers what was deleted until it comes back', async () => {
    const store = createPersonalStore(storage.repository());
    await store.apply({ events: { put: [event('a'), event('b')] } });
    const undo = await store.apply({ events: { remove: ['a'] } });
    const { data } = await storage.repository().load();
    expect(data.deletions).toEqual([{ id: 'a', deletedAt: expect.any(String) as string }]);
    expect(store.getState().data).toEqual(data);
    await store.apply(undo);
    const after = (await storage.repository().load()).data;
    expect(after.deletions).toBeUndefined();
    expect(after.events.map(({ title }) => title)).toEqual(['a', 'b']);
    // Another device may know of the deletion, so the event counts as changed since then.
    expect(after.events[0]!.updatedAt >= data.deletions![0]!.deletedAt).toBe(true);
  });

  it('stores nothing if one part of a change fails', async () => {
    const repository = storage.repository();
    await repository.apply({ events: { put: [event('a')] } });
    const broken = {
      ...event('b'),
      toJSON() {
        throw new Error('cannot be stored');
      },
    };
    await expect(
      repository.apply({ events: { remove: ['a'], put: [event('c'), broken] } }),
    ).rejects.toThrow();
    expect((await repository.load()).data.events).toEqual([event('a')]);
  });

  it('keeps unreadable records and reports them', async () => {
    const repository = storage.repository();
    await repository.load();
    await storage.addBroken('x');
    await repository.apply({ events: { put: [event('a')] } });
    const unreadable = backend === 'SQLite' ? 2 : 1;
    expect(await repository.load()).toMatchObject({ unreadable, data: { events: [event('a')] } });
    expect(await storage.countEvents()).toBe(unreadable + 1);
  });
});

describe('upgrades', () => {
  it('keeps data, and keeps the old version if a step fails', async () => {
    const old = await openDatabase(name);
    await old.put('events', event('a'));
    old.close();

    const failing = [
      ...UPGRADES,
      async (_db: unknown, transaction: { objectStore(name: string): { clear?(): unknown } }) => {
        await transaction.objectStore('events').clear?.();
        throw new Error('broken step');
      },
    ];
    await expect(openDatabase(name, failing)).rejects.toThrow();
    const same = await openDatabase(name);
    expect(same.version).toBe(UPGRADES.length);
    expect(await same.getAll('events')).toEqual([event('a')]);
    same.close();

    const next = await openDatabase(name, [
      ...UPGRADES,
      (database) => void database.createObjectStore('more'),
    ]);
    expect(next.version).toBe(UPGRADES.length + 1);
    expect(await next.getAll('events')).toEqual([event('a')]);
    next.close();
  });

  it('keeps the data of version 0.2', async () => {
    const old = await openDatabase(name, UPGRADES.slice(0, 1));
    await old.put('events', event('a'));
    old.close();
    const { data, unreadable } = await createIndexedDbRepository(engine, name).load();
    expect({ data, unreadable }).toEqual({
      data: { events: [event('a')], categories: [] },
      unreadable: 0,
    });
  });

  it('is not blocked by a tab with the old version', async () => {
    await openDatabase(name);
    const next = await openDatabase(name, [...UPGRADES, () => undefined]);
    expect(next.version).toBe(UPGRADES.length + 1);
    next.close();
  });
});

describe('upgrades of SQLite', () => {
  it('keeps data, and keeps the old version if a step fails', async () => {
    const database = nodeDatabase();
    await createSqliteRepository(engine, database, name).apply({ events: { put: [event('a')] } });
    const upgrades = [...SQL_UPGRADES, ['DELETE FROM events', 'broken']];
    await expect(nodeDatabase().open({ name, upgrades })).rejects.toThrow();
    const { data } = await createSqliteRepository(engine, nodeDatabase(), name).load();
    expect(data.events).toEqual([event('a')]);
  });
});

describe('personal store', () => {
  const settled = async (store: ReturnType<typeof createPersonalStore>, status = 'ready') => {
    await expect.poll(() => store.getState().status).toBe(status);
  };

  it('applies changes, undoes them, and follows other tabs', async () => {
    const one = createPersonalStore(createIndexedDbRepository(engine, name));
    const two = createPersonalStore(createIndexedDbRepository(engine, name));
    await Promise.all([settled(one), settled(two)]);
    const undo = await one.apply({ events: { put: [event('a')] } });
    expect(one.getState().data.events).toEqual([event('a')]);
    await expect.poll(() => two.getState().data.events).toEqual([event('a')]);
    await one.apply(undo);
    expect(one.getState().data.events).toEqual([]);
    await expect.poll(() => two.getState().data.events).toEqual([]);
  });

  it('shows no change that was not stored', async () => {
    const repository: PersonalDataRepository = {
      load: async () => ({ data: { events: [event('a')], categories: [] }, unreadable: 0 }),
      apply: () => Promise.reject(new Error('disk full')),
      subscribe: () => () => undefined,
    };
    const store = createPersonalStore(repository);
    await settled(store);
    await expect(store.apply({ events: { remove: ['a'] } })).rejects.toThrow('disk full');
    expect(store.getState().data.events).toEqual([event('a')]);
  });

  it('reports storage that cannot be opened', async () => {
    const store = createPersonalStore({
      load: () => Promise.reject(new Error('blocked')),
      apply: () => Promise.reject(new Error('blocked')),
      subscribe: () => () => undefined,
    });
    await settled(store, 'failed');
  });
});

describe.each(Object.entries(BACKENDS))('reminder log in %s', (backend, storage) => {
  const MINUTE = 60_000;
  const start = Date.parse('2026-12-24T12:00:00Z');
  const reminder = (eventId: string, at: number) => ({ eventId, step: 0, day: 1, at });

  it('hands every span of time to one tab only, without gaps', async () => {
    const one = storage.log();
    // SQLite has one window only, so there are no two logs that could get in each other's way.
    const two = backend === 'SQLite' ? one : storage.log();
    const spans: [number, number][] = [];
    const claim = (log: typeof one, now: number) =>
      log.claim(now, (after) => {
        spans.push([after, now]);
        return after < now ? [reminder(`e${now}`, now)] : [];
      });
    // Nothing is due before the first start.
    expect(await claim(one, start)).toEqual([]);
    const later = start + MINUTE;
    const results = await Promise.all([claim(one, later), claim(two, later)]);
    expect(results.map((due) => due.length).sort()).toEqual([0, 1]);
    await claim(two, later + MINUTE);
    expect(spans).toEqual([
      [start, start],
      [start, later],
      [later, later],
      [later, later + MINUTE],
    ]);
  });

  it('keeps the newest open reminder per event until it is dismissed or a week old', async () => {
    const log = storage.log();
    await log.claim(start, () => []);
    const now = start + 30 * 24 * 60 * MINUTE;
    const due = await log.claim(now, (after) => {
      expect(after).toBe(now - 7 * 24 * 60 * MINUTE);
      return [reminder('a', now - 2), reminder('b', now - 1), reminder('a', now)];
    });
    expect(due).toEqual([reminder('a', now), reminder('b', now - 1)]);
    const reopened = storage.log();
    expect(await reopened.open()).toEqual([reminder('a', now), reminder('b', now - 1)]);
    await reopened.dismiss(['a']);
    expect(await log.open()).toEqual([reminder('b', now - 1)]);
    await log.claim(now + 8 * 24 * 60 * MINUTE, () => []);
    expect(await log.open()).toEqual([]);
  });

  it('does not wait for the old time if the clock was set back', async () => {
    const log = storage.log();
    await log.claim(start, () => []);
    await log.claim(start - 60 * MINUTE, () => []);
    await log.claim(start - 59 * MINUTE, (after) => {
      expect(after).toBe(start - 60 * MINUTE);
      return [];
    });
  });

  it('tells its listeners', async () => {
    const log = storage.log();
    let calls = 0;
    const stop = log.subscribe(() => (calls += 1));
    await log.claim(start, () => [reminder('a', start)]);
    await log.dismiss(['a']);
    expect(calls).toBe(2);
    stop();
    await log.claim(start + 1, () => [reminder('a', start + 1)]);
    expect(calls).toBe(2);
  });
});

describe('reminder log in several tabs', () => {
  const start = Date.parse('2026-12-24T12:00:00Z');
  it('tells other tabs', async () => {
    const [one, two] = [createReminderLog(name), createReminderLog(name)];
    let calls = 0;
    two.subscribe(() => (calls += 1));
    await one.claim(start, () => [{ eventId: 'a', step: 0, day: 1, at: start }]);
    await expect.poll(() => calls).toBe(1);
  });
});
