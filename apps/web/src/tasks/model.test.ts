import { checkTask, dayToIso, isoToDay, occurrencesBetween, type Task } from '@rojan/event-engine';
import { describe, expect, it } from 'vitest';
import { engine } from '../calendar';
import { defaultSettings } from '../settings';
import {
  isRemindedOf,
  newSteps,
  overdueCount,
  readTask,
  sorted,
  taskEvents,
  taskOf,
  withDone,
  withoutList,
  withoutThisTime,
  withStep,
} from './model';

// A Saturday
const today = isoToDay(engine, '2026-12-26');
const NOW = '2026-12-26T10:00:00.000Z';
const NONE = { events: [], categories: [] };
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
    const [done] = withDone(task('a'), true, NONE, { now: NOW, today }).tasks!.put!;
    expect(done!.doneAt).toBe(NOW);
    expect(withDone(done!, false, NONE, { now: NOW, today }).tasks!.put![0]).not.toHaveProperty(
      'doneAt',
    );
    const steps = newSteps(['- Milk', '2. Bread', '  ', '☐ Eggs']);
    expect(steps.map(({ text }) => text)).toEqual(['Milk', 'Bread', 'Eggs']);
    const [ticked] = withStep(task('a', { steps }), steps[1]!.id, true, NOW).tasks!.put!;
    expect(ticked!.steps!.map(({ done }) => done)).toEqual([false, true, false]);
  });

  it('come back on their next day if they repeat', () => {
    const weekly = task('a', {
      ...readTask('Trash every Saturday', defaultSettings('en'), {
        today: today - 21,
        now: Date.parse(NOW) - 21 * 86_400_000,
        zone: 'Asia/Tehran',
      }),
      steps: [{ id: 's', text: 'Paper', done: true }],
    });
    const due = isoToDay(engine, weekly.due!);
    const { put } = withDone(weekly, true, NONE, { now: NOW, today }).tasks!;
    const [next, copy] = put!;
    // What was missed is not made up for, but today still counts.
    const following = isoToDay(engine, next!.due!);
    expect(following).toBeGreaterThanOrEqual(today);
    expect(following).toBeLessThan(today + 7);
    expect((following - due) % 7).toBe(0);
    expect(next!.steps![0]!.done).toBe(false);
    expect(next).not.toHaveProperty('doneAt');
    expect(copy).toMatchObject({ id: `a@${weekly.due}`, doneAt: NOW, due: weekly.due });
    expect(copy).not.toHaveProperty('recurrence');
    expect(checkTask(engine, next)).toEqual({ value: next });
    // Ticked early, or at a later day in the calendar.
    const later = withDone(next!, true, NONE, { now: NOW, today, day: following + 7 });
    expect(isoToDay(engine, later.tasks!.put![0]!.due!)).toBe(following + 14);
    expect(withoutThisTime(next!, { now: NOW, today })!.tasks!.put).toHaveLength(1);
  });

  it('keep the reminder of today when a missed day is ticked off', () => {
    const daily = {
      ...task('a', { due: dayToIso(engine, today - 1) }),
      ...readTask('Tea every day', defaultSettings('en'), {
        today: today - 1,
        now: Date.parse(NOW) - 86_400_000,
        zone: 'UTC',
      }),
    };
    const at = (one: Task) => occurrencesBetween(engine, taskEvents([one]), today, today, 'UTC');
    const [before] = at(daily);
    const reminder = { step: before!.step, day: before!.firstDay };
    const [next] = withDone(daily, true, NONE, { now: NOW, today }).tasks!.put!;
    const [after] = at(next!);
    expect(after!.step).not.toBe(reminder.step);
    expect(isRemindedOf(after!, reminder)).toBe(true);
    expect(isRemindedOf(after!, { ...reminder, day: today - 1 })).toBe(false);
  });

  it('are done for good after their last time, and keep only the latest copies', () => {
    const daily = {
      ...task('a', { due: dayToIso(engine, today) }),
      recurrence: {
        ...readTask('Tea every day', defaultSettings('en'), {
          today,
          now: Date.parse(NOW),
          zone: 'UTC',
        }).recurrence!,
        end: { count: 2 },
      },
    };
    const moment = { now: NOW, today };
    const [next] = withDone(daily, true, NONE, moment).tasks!.put!;
    expect(next!.recurrence!.end).toEqual({ count: 1 });
    const last = withDone(next!, true, NONE, moment).tasks!.put!;
    expect(last).toHaveLength(1);
    expect(last[0]!.doneAt).toBe(NOW);
    const copies = Array.from({ length: 30 }, (_, i) =>
      task(`a@${dayToIso(engine, today - 1 - i)}`, {
        doneAt: new Date(Date.parse(NOW) - (i + 1) * 86_400_000).toISOString(),
      }),
    );
    const { remove } = withDone(daily, true, { ...NONE, tasks: copies }, moment).tasks!;
    expect(remove).toEqual([copies[29]!.id]);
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
    expect(read('Water the plants every Friday')).toMatchObject({
      title: 'Water the plants',
      due: '2027-01-01',
      recurrence: { frequency: 'weekly', interval: 1 },
    });
    expect(read('هر شنبه بیرون بردن زباله', 'fa')).toMatchObject({
      title: 'بیرون بردن زباله',
      recurrence: { frequency: 'weekly', calendar: 'solar-hijri' },
    });
    expect(read('Friday').title).toBe('Friday');
    expect(checkTask(engine, { ...task('a'), ...read('Tea tomorrow') })).toHaveProperty('value');
  });
});
