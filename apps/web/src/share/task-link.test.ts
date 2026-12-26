import type { Task } from '@rojan/event-engine';
import { describe, expect, it } from 'vitest';
import { dataIn, encode, readShared } from './link';
import { linkToTasks, newTasks, readSharedTasks } from './task-link';

const NOW = '2026-12-26T10:00:00.000Z';
const task = (title: string, part: Partial<Task> = {}): Task => ({
  id: title,
  title,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...part,
});
const step = (text: string, done = false) => ({ id: text, text, done });
const through = (name: string | undefined, tasks: readonly Task[]) =>
  readSharedTasks(dataIn(linkToTasks({ name, tasks }, 'fa').url)!, NOW)!;

describe('a link to tasks', () => {
  it('brings one task with its checklist', () => {
    const sent = task('خرید 🎉', {
      due: '2027-01-01',
      time: { at: '17:00', zone: 'Asia/Tehran' },
      recurrence: {
        frequency: 'weekly',
        interval: 1,
        calendar: 'solar-hijri',
        anchor: { year: 1405, month: 10, day: 11 },
        missingDay: 'last-valid-day',
        removed: [],
      },
      notes: 'Bring?&#/+= "cake"',
      steps: [step('نان', true), step('Milk')],
      listId: 'secret',
      reminder: 10,
    });
    const { name, tasks } = through(undefined, [sent]);
    expect(name).toBeUndefined();
    expect(tasks).toHaveLength(1);
    const { listId: _, reminder: _r, ...given } = sent;
    const again = { id: tasks[0]!.id, createdAt: NOW, updatedAt: NOW, steps: tasks[0]!.steps };
    expect(tasks[0]).toEqual({ ...given, ...again });
    expect(tasks[0]!.steps!.map(({ done }) => done)).toEqual([true, false]);
    expect(tasks[0]!.id).not.toBe(sent.id);
    // What is only for the own device stays there.
    expect(tasks[0]).not.toHaveProperty('listId');
    expect(tasks[0]).not.toHaveProperty('reminder');
  });

  it('brings a list, and says what does not fit', () => {
    const { name, tasks } = through('Home', [task('a'), task('b')]);
    expect([name, tasks.map(({ title }) => title)]).toEqual(['Home', ['a', 'b']]);
    const long = linkToTasks({ tasks: [task('a', { notes: 'x'.repeat(5000) })] }, 'en');
    expect(long).toMatchObject({ withoutNotes: true, left: 0 });
    const many = Array.from({ length: 150 }, (_, i) => task(`Task number ${i}`));
    const cut = linkToTasks({ name: 'Many', tasks: many }, 'en');
    expect(cut.url.length).toBeLessThanOrEqual(2000);
    const kept = readSharedTasks(dataIn(cut.url)!, NOW)!.tasks.length;
    expect(kept).toBeGreaterThan(20);
    expect(kept + cut.left).toBe(150);
  });

  it('says that a very long task may be cut off', () => {
    const steps = Array.from({ length: 100 }, (_, i) => step(`یک مورد خیلی طولانی ${i}`));
    expect(linkToTasks({ tasks: [task('a', { steps })] }, 'fa')).toMatchObject({
      left: 0,
      tooLong: true,
    });
    expect(linkToTasks({ tasks: [task('a')] }, 'fa').tooLong).toBe(false);
  });

  it('adds only what is new when a list comes again', () => {
    const recurrence = {
      frequency: 'weekly',
      interval: 1,
      calendar: 'gregorian',
      anchor: { year: 2027, month: 1, day: 2 },
      missingDay: 'last-valid-day',
      removed: [],
    } as const;
    const trash = task('Trash', { due: '2027-01-02', recurrence });
    const moved = { ...recurrence, anchor: { year: 2027, month: 1, day: 9 } };
    const own = [
      task('Shop', { steps: [step('Milk', true)] }),
      { ...trash, due: '2027-01-09', recurrence: moved },
      task('Bread', { doneAt: NOW }),
      task('Bill', { due: '2027-01-02', doneAt: NOW }),
    ];
    const names = (...shared: Task[]) => newTasks(shared, own).map(({ title }) => title);
    const bill = task('Bill', { due: '2027-01-02' });
    expect(names(task('Shop', { steps: [step('Milk')] }), trash, bill)).toEqual([]);
    expect(names(task('Tea'), task('Bread'), { ...trash, due: '2027-01-03' })).toEqual([
      'Tea',
      'Bread',
      'Trash',
    ]);
  });

  it('refuses what is broken or something else', () => {
    const data = dataIn(linkToTasks({ tasks: [task('a')] }, 'en').url)!;
    expect(readSharedTasks(data.slice(0, -9), NOW)).toBeUndefined();
    expect(readShared(data, 'a', NOW)).toBeUndefined();
    for (const value of [
      { v: 1, t: 'a', s: '2027-01-01' },
      { v: 1, k: 'tasks', i: [] },
      { v: 1, k: 'tasks', i: [null] },
      { v: 1, k: 'tasks', i: [{ t: '' }] },
      { v: 1, k: 'tasks', i: [{ t: 'a', s: 'x' }] },
      { v: 1, k: 'tasks', i: [{ t: 'a' }, { t: 'b' }] },
      { v: 2, k: 'tasks', i: [{ t: 'a' }] },
      { v: 1, k: 'tasks', l: '', i: [{ t: 'a' }] },
    ]) {
      expect(readSharedTasks(encode(value), NOW)).toBeUndefined();
    }
  });
});
