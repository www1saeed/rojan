import { describe, expect, it } from 'vitest';
import {
  applyChange,
  compareData,
  exchangeChange,
  invertChange,
  withDeletions,
  type Choice,
  type PersonalChange,
  type PersonalData,
  type PersonalEvent,
} from '../src/index';
import { event } from './helpers';

const at = (hour: number) => `2026-12-26T${String(hour).padStart(2, '0')}:00:00.000Z`;
const NOW = at(20);
const make = (id: string, title: string, hour: number, more: Partial<PersonalEvent> = {}) => ({
  ...event('2026-12-24'),
  id,
  title,
  updatedAt: at(hour),
  ...more,
});
const data = (events: PersonalEvent[], deleted: Record<string, number> = {}): PersonalData => ({
  events,
  categories: [],
  ...(Object.keys(deleted).length > 0
    ? { deletions: Object.entries(deleted).map(([id, hour]) => ({ id, deletedAt: at(hour) })) }
    : {}),
});
const change = (data: PersonalData, next: PersonalChange, hour = 20) =>
  applyChange(data, withDeletions(data, next, at(hour)));
const exchange = (
  mine: PersonalData,
  theirs: PersonalData,
  choices: Record<string, Choice> = {},
  hour = 20,
) => change(mine, exchangeChange(mine, theirs, new Map(Object.entries(choices)), at(hour)), hour);
const titles = ({ events }: PersonalData) => events.map(({ title }) => title).sort();

describe('deletions', () => {
  it('are remembered, forgotten when the event comes back, and undone', () => {
    const before = data([make('a', 'A', 1)]);
    const next = withDeletions(before, { events: { remove: ['a'] } }, NOW);
    const after = applyChange(before, next);
    expect(after).toEqual(data([], { a: 20 }));
    // It comes back with a new time, so that a device that knows of the deletion follows.
    const undone = change(after, invertChange(before, next), 21);
    expect(undone).toEqual(data([make('a', 'A', 21)]));
    expect(titles(exchange(after, undone))).toEqual(['A']);
    expect(change(after, { events: { put: [make('a', 'A', 21)] } }).deletions).toBeUndefined();
  });
});

describe('exchange between two devices', () => {
  it('adds what is new and leaves equal events alone', () => {
    const same = make('a', 'Same', 1);
    const mine = data([same, make('b', 'Mine', 1)]);
    const theirs = data([{ ...same, updatedAt: at(5) }, make('c', 'Theirs', 1)]);
    expect(compareData(mine, theirs).differences).toEqual([]);
    expect(titles(exchange(mine, theirs))).toEqual(['Mine', 'Same', 'Theirs']);
  });

  it('names every difference and prefers the later version', () => {
    const mine = data([make('a', 'Old', 1), make('b', 'New', 9)]);
    const theirs = data([make('a', 'Newer', 2), make('b', 'Older', 8)]);
    expect(compareData(mine, theirs).differences.map(({ later }) => later)).toEqual([
      'theirs',
      'mine',
    ]);
    expect(titles(exchange(mine, theirs))).toEqual(['New', 'Newer']);
  });

  it('carries a deletion over, unless the event was changed later', () => {
    const mine = data([make('a', 'Deleted there', 1), make('b', 'Changed here', 9)]);
    const theirs = data([], { a: 5, b: 5 });
    const after = exchange(mine, theirs);
    expect(titles(after)).toEqual(['Changed here']);
    expect(after.deletions).toEqual([{ id: 'a', deletedAt: at(5) }]);
  });

  it('keeps deleted here what was not changed there afterwards', () => {
    const mine = data([], { a: 5, b: 5 });
    const theirs = data([make('a', 'Old', 1), make('b', 'Changed there', 9)]);
    expect(compareData(mine, theirs)).toMatchObject({ stayDeleted: 1, added: [] });
    const after = exchange(mine, theirs);
    expect(titles(after)).toEqual(['Changed there']);
    expect(after.deletions).toEqual([{ id: 'a', deletedAt: at(5) }]);
  });

  it.each<Record<string, Choice>>([
    {},
    { a: 'mine', b: 'mine', c: 'mine', d: 'mine' },
    { a: 'theirs', b: 'theirs', c: 'theirs', d: 'theirs' },
    { a: 'theirs', b: 'mine', c: 'theirs', d: 'mine' },
  ])('leads both devices to the same state with the choices %j', (choices) => {
    const mine = data([make('a', 'A here', 3), make('b', 'B here', 1), make('c', 'C', 1)], {
      d: 4,
      e: 2,
    });
    const theirs = data([make('a', 'A there', 2), make('b', 'B there', 2), make('d', 'D', 9)], {
      c: 5,
      f: 6,
    });
    const first = exchange(mine, theirs, choices);
    // The other device takes over the result without having to choose again.
    const second = exchange(theirs, first, {}, 21);
    expect(titles(second)).toEqual(titles(first));
    const ids = ({ deletions = [] }: PersonalData) => deletions.map(({ id }) => id).sort();
    expect(ids(second)).toEqual(ids(first));
    expect(compareData(first, second)).toEqual({
      added: [],
      differences: [],
      stayDeleted: 0,
    });
  });

  it('deletes a category only if no event needs it', () => {
    const categories = [
      { id: 'x', name: 'X', color: 'blue' },
      { id: 'y', name: 'Y', color: 'blue' },
    ] as const;
    const mine = { ...data([make('a', 'A', 1, { categoryId: 'x' })]), categories };
    const after = exchange(mine, data([], { x: 5, y: 5 }));
    expect(after.categories.map(({ id }) => id)).toEqual(['x']);
    expect(after.deletions?.map(({ id }) => id)).toEqual(['y']);
    // One that was deleted here does not come back by itself.
    const without = data([], { x: 5 });
    expect(exchange(without, { ...data([]), categories }).categories.map(({ id }) => id)).toEqual([
      'y',
    ]);
  });
});
