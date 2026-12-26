import { applyChange, type PersonalData, type Task } from '@rojan/event-engine';
import { describe, expect, it } from 'vitest';
import { changeOf } from './ticked';

const task = (part: Partial<Task>): Task => ({
  id: 'a',
  title: 'Trash',
  due: '2026-12-24',
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  ...part,
});
const data = (...tasks: Task[]): PersonalData => ({ events: [], categories: [], tasks });
const daily: Partial<Task> = {
  recurrence: {
    frequency: 'daily',
    interval: 1,
    calendar: 'gregorian',
    anchor: { year: 2026, month: 12, day: 24 },
    missingDay: 'last-valid-day',
    removed: [],
  },
};
const at = (day: number, hour = 9) => Date.UTC(2026, 11, day, hour);
const after = (before: PersonalData, ...ticked: Parameters<typeof changeOf>[0]) => {
  const found = changeOf(ticked, before, 'Europe/Berlin');
  return found && applyChange(before, found.change).tasks!;
};

describe('what was ticked off outside of the app', () => {
  it('is done at the moment of the tap', () => {
    const [done] = after(data(task({})), { id: 'a', day: '2026-12-24', at: at(24) })!;
    expect(done!.doneAt).toBe('2026-12-24T09:00:00.000Z');
  });

  it('moves a repeating task for each of its days', () => {
    const before = data(task(daily));
    const list = [
      { id: 'a', day: '2026-12-25', at: at(25) },
      { id: 'a', day: '2026-12-24', at: at(24) },
    ];
    const tasks = after(before, ...list)!;
    expect(tasks.find(({ id }) => id === 'a')!.due).toBe('2026-12-26');
    const done = tasks.filter(({ doneAt }) => doneAt).map(({ due }) => due);
    expect(done.sort()).toEqual(['2026-12-24', '2026-12-25']);
    // The app was closed in between, so the same list comes again.
    expect(changeOf(list, { ...before, tasks }, 'Europe/Berlin')).toBeUndefined();
  });

  it('leaves out what is done, moved or deleted', () => {
    const tick = { id: 'a', day: '2026-12-24', at: at(24) };
    expect(after(data(), tick)).toBeUndefined();
    expect(after(data(task({ doneAt: '2026-12-24T08:00:00.000Z' })), tick)).toBeUndefined();
    expect(after(data(task({ due: '2026-12-30' })), tick)).toBeUndefined();
  });
});
