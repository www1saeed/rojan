import { describe, expect, it } from 'vitest';
import {
  copyOf,
  planCopy,
  writtenBy,
  type KnownRow,
  type RowChange,
  type Written,
} from '../src/index';
import { day, engine, event, series, today } from './helpers';

type Event = Parameters<typeof copyOf>[1];
const rows = (e: Event, on = today) => copyOf(engine, e, on).rows;
const written = (e: Event) => writtenBy(copyOf(engine, e, today));
/** What the calendar holds after a copy. */
const stored = (e: Event, on = today): KnownRow[] =>
  rows(e, on).map(({ key, start }, i) => ({ id: `row${i}`, key, start, exceptions: [] }));
const plan = (known: readonly KnownRow[], e: Event, on = today, before: Written = {}) =>
  planCopy(known, copyOf(engine, e, on), before);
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

  it('drops changed occurrences that are no longer part of the series', () => {
    const start = rows(weekly())[0]!.start;
    const week = 7 * 86_400_000;
    const exceptions = [1, 2, 3].map((n) => ({ id: `week${n}`, original: start + n * week }));
    const known = [{ id: 'series', key: '', start, exceptions }];
    const rule = (more: Parameters<typeof series>[3]) =>
      series('gregorian', [2026, 12, 24], 'weekly', more);
    expect(deleted(plan(known, rule({ interval: 2 })))).toEqual(['week1', 'week3']);
    expect(deleted(plan(known, rule({ end: { count: 3 } })))).toEqual(['week3']);
  });

  it('checks changed occurrences by the clock of the event', () => {
    const time = { start: '00:30', end: '01:00', zone: 'Asia/Tehran' };
    const e = series('gregorian', [2026, 12, 24], 'weekly', {}, { time });
    const start = rows(e)[0]!.start;
    const exceptions = [{ id: 'x', original: start + 7 * 86_400_000 }];
    expect(deleted(plan([{ id: 'series', key: '', start, exceptions }], e))).toEqual([]);
  });

  it('leaves single occurrences where the user has moved them, and deleted ones away', () => {
    const before = stored(monthly());
    const moved = { ...before[1]!, start: before[1]!.start + 86_400_000 };
    const known = [before[0]!, moved, ...before.slice(3)];
    const changes = plan(known, { ...monthly(), title: 'New' }, today, written(monthly()));
    expect(changes.filter(({ keepTime }) => keepTime).map(({ id }) => id)).toEqual(['row1']);
    expect(changes.filter(({ id }) => !id)).toEqual([]);
    expect(deleted(changes)).toEqual([]);

    // Another time in Rojan counts for all of them.
    const time = { start: '09:00', end: '10:00', zone: 'UTC' };
    const later = plan(known, { ...monthly(), time }, today, written(monthly()));
    expect(later.some(({ keepTime }) => keepTime)).toBe(false);
  });

  it('writes an occurrence again that was removed and restored in Rojan', () => {
    const known = stored(monthly([2]));
    const changes = plan(known, monthly(), today, written(monthly([2])));
    expect(changes.filter(({ id }) => !id)).toMatchObject([{ row: { key: '2' } }]);
  });

  it('writes everything if the whole copy is gone', () => {
    expect(plan([], monthly(), today, written(monthly()))).toHaveLength(rows(monthly()).length);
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
