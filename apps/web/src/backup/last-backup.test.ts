import type { PersonalData, PersonalEvent } from '@rojan/event-engine';
import { expect, it } from 'vitest';
import { createLastBackup, nameFor, outdated, printOf, wantsBackup } from './last-backup';

const DAY = 86_400_000;
const NOW = Date.parse('2027-01-31T12:00:00.000Z');
const event = (id: number, daysAgo: number): PersonalEvent => {
  const at = new Date(NOW - daysAgo * DAY).toISOString();
  const day = '2027-01-01';
  return { id: `${id}`, title: 'A', startDate: day, endDate: day, createdAt: at, updatedAt: at };
};
const events = (count: number, daysAgo: number): PersonalData => ({
  events: Array.from({ length: count }, (_, id) => event(id, daysAgo)),
  categories: [],
});

it('suggests a backup only when much would be lost', () => {
  expect(wantsBackup({ events: [], categories: [] }, {}, NOW)).toBe(false);
  expect(wantsBackup(events(10, 15), {}, NOW)).toBe(true);
  expect(wantsBackup(events(10, 13), {}, NOW)).toBe(false);
  expect(wantsBackup(events(9, 15), {}, NOW)).toBe(false);
  expect(wantsBackup(events(10, 5), { at: NOW - 31 * DAY }, NOW)).toBe(true);
  expect(wantsBackup(events(10, 5), { at: NOW - 29 * DAY }, NOW)).toBe(false);
  // Nothing has changed since.
  expect(wantsBackup(events(10, 50), { at: NOW - 40 * DAY }, NOW)).toBe(false);
  expect(wantsBackup(events(10, 15), { quietUntil: NOW + 1 }, NOW)).toBe(false);
});

it('counts deleted entries as changes', () => {
  const deletions = Array.from({ length: 9 }, (_, id) => ({
    id: `x${id}`,
    deletedAt: new Date(NOW - DAY).toISOString(),
  }));
  const data = { ...events(1, 5), deletions };
  expect(wantsBackup(data, { at: NOW - 31 * DAY }, NOW)).toBe(true);
});

it('recognizes the same data in another order', () => {
  const { events: list } = events(3, 1);
  const data: PersonalData = { events: list, categories: [] };
  expect(printOf({ categories: [], events: [...list].reverse() }, {})).toBe(printOf(data, {}));
  expect(
    printOf({ ...data, events: [{ ...list[0]!, title: 'B' }, ...list.slice(1)] }, {}),
  ).not.toBe(printOf(data, {}));
  expect(printOf(data, { city: 'A' })).not.toBe(printOf(data, { city: 'B' }));
});

it('keeps the last backup of each of seven days, and those of other devices', () => {
  const names = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((ago) => nameFor('aa', NOW - ago * DAY));
  const written = nameFor('aa', NOW);
  const earlier = nameFor('aa', NOW - 3_600_000);
  const others = [nameFor('bb', NOW - 90 * DAY), 'rojan-auto-notes.txt'];
  expect(
    outdated(
      { names: [earlier, ...names, ...others], written },
      { device: 'aa', files: [earlier, ...names] },
    ).sort(),
  ).toEqual([...names.slice(0, 4), earlier].sort());
});

it('never removes the file just written, whatever the clock says', () => {
  const later = [1, 2, 3, 4, 5, 6, 7, 8].map((days) => nameFor('aa', NOW + days * DAY));
  const written = nameFor('aa', NOW);
  expect(outdated({ names: [...later, written], written }, { device: 'aa', files: later })).toEqual(
    [later[0], later[1]],
  );
});

it('remembers and forgets', () => {
  const stored = new Map<string, string>();
  const memory = {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
  };
  const last = createLastBackup(() => memory);
  last.set({ at: 5, folder: 'A' });
  last.set({ folder: undefined, failed: false });
  expect(createLastBackup(() => memory).get()).toEqual({ at: 5, failed: false });
  stored.set('rojan.backup', 'broken');
  expect(createLastBackup(() => memory).get()).toEqual({});
});

it('does not take a file that was cut off for a backup', () => {
  const written = nameFor('aa', NOW);
  const good = nameFor('aa', NOW - 26 * 3_600_000);
  const cut = nameFor('aa', NOW - 25 * 3_600_000);
  const there = { names: [good, cut, written], written };
  expect(outdated(there, { device: 'aa', files: [good] })).toEqual([cut]);
});

it('knows the new file by the name that it got, and removes nothing without it', () => {
  const today = nameFor('aa', NOW - 3_600_000);
  const written = nameFor('aa', NOW).replace('.json', ' (1).json');
  const own = { device: 'aa', files: [today] };
  expect(outdated({ names: [today, written], written }, own)).toEqual([today]);
  expect(outdated({ names: [today, written], written: '' }, own)).toEqual([]);
});
