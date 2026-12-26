import { describe, expect, it } from 'vitest';
import { comparePlan, plannedId, type PlannedReminder } from './planned';

const NOW = 1_000_000_000;
const HOUR = 3_600_000;
const reminder = (eventId: string, at: number, title = 'Title'): PlannedReminder => ({
  eventId,
  title,
  body: '10:00',
  at,
  day: 5,
});
const known = (r: PlannedReminder) => ({ id: plannedId(r), eventId: r.eventId, at: r.at });

describe('planned reminders', () => {
  it('have an ID that Android accepts and that follows their content', () => {
    const ids = Array.from({ length: 5000 }, (_, i) =>
      plannedId(reminder('a', i * 60_000, 'تولد 🎂')),
    );
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => Number.isInteger(id) && id >= 0 && id <= 0x7fffffff)).toBe(true);
    expect(plannedId(reminder('a', 1))).toBe(plannedId(reminder('a', 1)));
    expect(plannedId(reminder('a', 1))).not.toBe(plannedId(reminder('a', 1, 'Other')));
    expect(plannedId(reminder('a', 1))).not.toBe(plannedId(reminder('b', 1)));
  });

  it('change only where something changed', () => {
    const [same, old, next] = [1, 2, 3].map((n) => reminder(`e${n}`, NOW + n * HOUR));
    const result = comparePlan([same!, old!].map(known), new Set(), [same!, next!], NOW);
    expect(result.cancel).toEqual([plannedId(old!)]);
    expect([...result.add.values()]).toEqual([next]);
    expect(result).toMatchObject({ forget: [], missed: [] });
  });

  it('are all planned again on request', () => {
    const same = reminder('a', NOW + HOUR);
    const result = comparePlan([known(same)], new Set(), [same], NOW, true);
    expect([...result.add.values()]).toEqual([same]);
    expect(result.cancel).toEqual([]);
  });

  it('are left alone when they are just due', () => {
    const due = reminder('a', NOW - 5000);
    expect(comparePlan([known(due)], new Set(), [due], NOW)).toEqual({
      add: new Map(),
      cancel: [],
      forget: [],
      missed: [],
    });
  });

  it('count as missed if they were neither shown nor handled, also in another language', () => {
    const [missed, shown] = [reminder('a', NOW - HOUR), reminder('b', NOW - HOUR)];
    const translated = [missed, shown].map((r) => ({ ...r, body: '۱۰:۰۰' }));
    const visible = new Set([plannedId(shown)]);
    const result = comparePlan([known(missed), known(shown)], visible, translated, NOW);
    expect(result.missed).toEqual([translated[0]]);
    expect(result).toMatchObject({ cancel: [], forget: [] });
  });

  it('are forgotten when the event is gone, and never planned for the past', () => {
    const gone = reminder('a', NOW - HOUR);
    const past = reminder('b', NOW - HOUR);
    const result = comparePlan([known(gone)], new Set(), [past], NOW);
    expect(result.forget).toEqual([plannedId(gone)]);
    expect(result.add.size).toBe(0);
    expect(result.missed).toEqual([]);
  });

  it('are not missed while the user has put them off', () => {
    const late = reminder('a', NOW - HOUR);
    const later = { ...known(late), later: NOW + HOUR };
    expect(comparePlan([later], new Set(), [late], NOW).missed).toEqual([]);
    expect(comparePlan([later], new Set(), [], NOW).forget).toEqual([later.id]);
    expect(comparePlan([later], new Set(), [late], NOW + 2 * HOUR).missed).toEqual([late]);
  });

  it('are new ones when they get buttons', () => {
    const before = reminder('task:a', NOW + HOUR);
    expect(plannedId({ ...before, taskDay: '2026-12-24' })).not.toBe(plannedId(before));
  });
});
