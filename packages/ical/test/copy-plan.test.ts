import { describe, expect, it } from 'vitest';
import { calendarRows, copiedSince, planCopy, type KnownRow, type RowChange } from '../src/index';
import { day, engine, event, series, today } from './helpers';

type Event = Parameters<typeof calendarRows>[1];
const rows = (e: Event, on = today) => calendarRows(engine, e, on);
/** What the calendar holds after a copy. */
const stored = (e: Event, on = today): KnownRow[] =>
  rows(e, on).map(({ key, start }, i) => ({ id: `row${i}`, key, start, exceptions: [] }));
const plan = (known: readonly KnownRow[], e: Event, on = today) =>
  planCopy(known, rows(e, on), copiedSince(on));
const deleted = (changes: readonly RowChange[]) =>
  changes.filter(({ row }) => !row).map(({ id }) => id);

const monthly = (removed: number[] = []) =>
  series('solar-hijri', [1405, 10, 3], 'monthly', { removed });
const weekly = (removed: number[] = []) =>
  series('gregorian', [2026, 12, 24], 'weekly', { removed });

describe('bringing a copy up to date', () => {
  it('writes and updates a single event in place', () => {
    expect(plan([], event('2026-12-24'))).toMatchObject([{ row: { key: '' } }]);
    const changes = plan(stored(event('2026-12-24')), event('2026-12-25'));
    expect(changes).toMatchObject([{ id: 'row0', row: { title: 'Test' } }]);
  });

  it('keeps every other row on its date when one occurrence is removed', () => {
    const before = stored(monthly());
    const changes = plan(before, monthly([2]));
    expect(deleted(changes)).toEqual(['row2']);
    const updates = changes.filter(({ row }) => row);
    expect(updates).toHaveLength(before.length - 1);
    for (const { id, row } of updates) {
      expect(before.find((old) => old.id === id)?.start).toBe(row?.start);
    }
  });

  it('keeps the past when time has passed', () => {
    const later = day('gregorian', 2029, 12, 24);
    const changes = plan(stored(monthly()), monthly(), later);
    expect(deleted(changes)).toEqual([]);
    expect(changes.some(({ id }) => !id)).toBe(true);
  });

  it('keeps occurrences changed in the other calendar, unless they are gone here', () => {
    const start = rows(weekly())[0]!.start;
    const week = 7 * 86_400_000;
    const exceptions = [
      { id: 'moved', original: start + week },
      { id: 'cancelled', original: start + 2 * week },
    ];
    const known = [{ id: 'series', key: '', start, exceptions }];
    expect(deleted(plan(known, { ...weekly(), title: 'New' }))).toEqual([]);
    expect(deleted(plan(known, weekly([1])))).toEqual(['moved']);
    expect(deleted(plan(known, event('2026-12-24')))).toEqual(['moved', 'cancelled']);
  });

  it('replaces rows when a series changes its kind, and what was split off elsewhere', () => {
    const single = stored(monthly()).map(({ id }) => id);
    expect(deleted(plan(stored(monthly()), weekly()))).toEqual(single);
    expect(deleted(plan(stored(weekly()), monthly()))).toEqual(['row0']);
    const [first] = stored(weekly());
    const split = { ...first!, id: 'later', start: first!.start + 1e9 };
    expect(deleted(plan([split, first!], weekly()))).toEqual(['later']);
  });
});
