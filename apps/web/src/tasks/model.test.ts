import { checkTask, dayToIso, isoToDay, type Task } from '@rojan/event-engine';
import { describe, expect, it } from 'vitest';
import { engine } from '../calendar';
import { defaultSettings } from '../settings';
import {
  newSteps,
  overdueCount,
  readTask,
  sorted,
  taskEvents,
  taskOf,
  withDone,
  withoutList,
  withStep,
} from './model';

// A Saturday
const today = isoToDay(engine, '2026-12-26');
const NOW = '2026-12-26T10:00:00.000Z';
const task = (id: string, part: Partial<Task> = {}): Task => ({
  id,
  title: id,
  createdAt: NOW,
  updatedAt: NOW,
  ...part,
});

describe('tasks', () => {
  it('are sorted by their days, and what is done is last', () => {
    const tasks = [
      task('undated'),
      task('late', { due: '2026-12-25' }),
      task('evening', { due: '2026-12-26', time: { at: '20:00', zone: 'Asia/Tehran' } }),
      task('morning', { due: '2026-12-26', time: { at: '08:00', zone: 'Asia/Tehran' } }),
      task('next', { due: '2027-01-01' }),
      task('done', { due: '2026-12-20', doneAt: NOW }),
      task('done later', { doneAt: '2026-12-26T11:00:00.000Z' }),
    ];
    const { open, done } = sorted(tasks, today);
    expect(open.map(({ group, tasks }) => [group, tasks.map(({ id }) => id)])).toEqual([
      ['overdue', ['late']],
      ['today', ['morning', 'evening']],
      ['coming', ['next']],
      ['undated', ['undated']],
    ]);
    expect(done.map(({ id }) => id)).toEqual(['done later', 'done']);
    expect(overdueCount(tasks, today)).toBe(1);
  });

  it('appear in the calendar while they are open and have a day', () => {
    const due = task('a', {
      due: '2026-12-26',
      time: { at: '20:00', zone: 'Asia/Tehran' },
      reminder: 10,
    });
    const events = taskEvents([due, task('b'), task('c', { due: '2026-12-26', doneAt: NOW })]);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      id: 'task:a',
      startDate: '2026-12-26',
      time: { start: '20:00', end: '20:00' },
      reminders: [10],
    });
    expect(taskOf(events[0]!, { events: [], categories: [], tasks: [due] })).toBe(due);
  });

  it('are ticked off and opened again', () => {
    const [done] = withDone(task('a'), true, NOW).tasks!.put!;
    expect(done!.doneAt).toBe(NOW);
    expect(withDone(done!, false, NOW).tasks!.put![0]).not.toHaveProperty('doneAt');
    const steps = newSteps(['- Milk', '2. Bread', '  ', '☐ Eggs']);
    expect(steps.map(({ text }) => text)).toEqual(['Milk', 'Bread', 'Eggs']);
    const [ticked] = withStep(task('a', { steps }), steps[1]!.id, true, NOW).tasks!.put!;
    expect(ticked!.steps!.map(({ done }) => done)).toEqual([false, true, false]);
  });

  it('stay when their list is deleted', () => {
    const data = {
      events: [],
      categories: [],
      tasks: [task('a', { listId: 'x' }), task('b', { listId: 'y' })],
    };
    const change = withoutList(data, 'x', NOW);
    expect(change.lists!.remove).toEqual(['x']);
    expect(change.tasks!.put!.map(({ id, listId }) => [id, listId])).toEqual([['a', undefined]]);
  });

  it('are read from one line', () => {
    const read = (text: string, locale: 'en' | 'de' | 'fa' = 'en') =>
      readTask(text, defaultSettings(locale), {
        today,
        now: Date.parse(NOW),
        zone: 'Asia/Tehran',
      });
    expect(read('Buy a present on Friday at 5pm')).toEqual({
      title: 'Buy a present',
      due: '2027-01-01',
      time: { at: '17:00', zone: 'Asia/Tehran' },
      reminder: 0,
    });
    expect(read('Milch kaufen morgen', 'de')).toEqual({
      title: 'Milch kaufen',
      due: dayToIso(engine, today + 1),
    });
    expect(read('جمعه ساعت ۵ بعدازظهر خرید هدیه', 'fa')).toMatchObject({
      title: 'خرید هدیه',
      due: '2027-01-01',
      time: { at: '17:00' },
    });
    expect(read('Call the plumber')).toEqual({ title: 'Call the plumber' });
    // Nothing gets lost that a task cannot have.
    expect(read('Water the plants every Friday')).toEqual({
      title: 'Water the plants every Friday',
    });
    expect(read('Friday').title).toBe('Friday');
    expect(checkTask(engine, { ...task('a'), ...read('Tea tomorrow') })).toHaveProperty('value');
  });
});
