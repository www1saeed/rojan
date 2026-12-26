import { describe, expect, it } from 'vitest';
import {
  applyChange,
  checkTask,
  checkTaskList,
  checkFast,
  checkTemplate,
  exchangeChange,
  invertChange,
  readBackup,
  restoreChange,
  withDeletions,
  writeBackup,
  type PersonalData,
  type Task,
} from '../src/index';
import { engine } from './helpers';

const at = (hour: number) => `2026-12-26T${String(hour).padStart(2, '0')}:00:00.000Z`;
const task = (id: string, hour: number, part: Partial<Task> = {}): Task => ({
  id,
  title: id,
  createdAt: at(1),
  updatedAt: at(hour),
  ...part,
});
const list = { id: 'l', name: 'Home', createdAt: at(1), updatedAt: at(1) };
const data = (tasks: Task[], more: Partial<PersonalData> = {}): PersonalData => ({
  events: [],
  categories: [],
  tasks,
  ...more,
});

describe('tasks', () => {
  it('keep what is valid and refuse the rest', () => {
    const full = task('a', 2, {
      notes: 'Note',
      listId: 'l',
      due: '2026-12-31',
      time: { at: '20:00', zone: 'Asia/Tehran' },
      reminder: 30,
      steps: [{ id: '1', text: 'Milk', done: true }],
      doneAt: at(3),
    });
    expect(checkTask(engine, { ...full, unknown: 1 })).toEqual({ value: full });
    // Without a day, a time and a reminder mean nothing.
    const { value } = checkTask(engine, { ...full, due: undefined }) as { value: Task };
    expect(value).not.toHaveProperty('time');
    expect(value).not.toHaveProperty('reminder');
    const problem = (part: object) => checkTask(engine, { ...full, ...part });
    expect(problem({ title: ' ' })).toEqual({ problem: 'title' });
    expect(problem({ due: '2026-02-30' })).toEqual({ problem: 'date' });
    expect(problem({ time: { at: '25:00', zone: 'UTC' } })).toEqual({ problem: 'time' });
    expect(problem({ reminder: -540 })).toEqual({ problem: 'reminder' });
    expect(problem({ time: undefined, reminder: -540 })).toHaveProperty('value');
    const step = { id: '1', text: 'a', done: false };
    expect(problem({ steps: [step, step] })).toEqual({ problem: 'malformed' });
    expect(checkTaskList({ ...list, name: '' })).toEqual({ problem: 'title' });
  });

  it('are in the backup, which older versions refuse then', () => {
    const all = data([task('a', 2)], {
      lists: [list],
      phrases: [{ ...list, id: 'p', name: 'Milk' }],
    });
    const text = writeBackup({ createdAt: at(5), data: all });
    expect(JSON.parse(text)).toHaveProperty('schemaVersion', 6);
    expect(readBackup(engine, text)).toMatchObject({ backup: { data: all } });
    const none = writeBackup({ createdAt: at(5), data: { events: [], categories: [] } });
    expect(JSON.parse(none)).toHaveProperty('schemaVersion', 2);
    const broken = text.replace('"title": "a"', '"title": ""');
    expect(readBackup(engine, broken)).toEqual({ problem: 'invalid-entry' });
    const now = data([task('a', 3, { title: 'newer' }), task('b', 1)]);
    expect(applyChange(now, restoreChange(now, all, 'merge')).tasks).toHaveLength(2);
    expect(applyChange(now, restoreChange(now, all, 'merge')).tasks![0]!.title).toBe('newer');
    expect(applyChange(now, restoreChange(now, all, 'replace'))).toEqual(all);
  });

  it('come back with undo, and remember their deletion', () => {
    const before = data([task('a', 2)]);
    const change = withDeletions(before, { tasks: { remove: ['a'] } }, at(4));
    const after = applyChange(before, change);
    expect(after).not.toHaveProperty('tasks');
    expect(after.deletions).toEqual([{ id: 'a', deletedAt: at(4) }]);
    expect(applyChange(after, invertChange(before, change))).toEqual(before);
  });

  it('become the same on two devices, in both directions', () => {
    const phone = data([task('a', 5, { title: 'phone' }), task('gone', 2), task('b', 2)]);
    const computer = data([task('a', 3), task('c', 2), task('kept', 9)], {
      lists: [list],
      phrases: [
        { ...list, id: 'p', name: 'Milk' },
        { ...list, id: 'old', name: 'Tea' },
      ],
      deletions: [
        { id: 'gone', deletedAt: at(4) },
        { id: 'b', deletedAt: at(1) },
      ],
    });
    const withDeleted = {
      ...phone,
      deletions: [
        { id: 'kept', deletedAt: at(8) },
        { id: 'old', deletedAt: at(8) },
      ],
    };
    const next = applyChange(withDeleted, exchangeChange(withDeleted, computer, new Map(), at(20)));
    const other = applyChange(computer, exchangeChange(computer, withDeleted, new Map(), at(20)));
    const titles = ({ tasks = [] }: PersonalData) => tasks.map(({ title }) => title).sort();
    expect(titles(next)).toEqual(['b', 'c', 'kept', 'phone']);
    expect(titles(other)).toEqual(titles(next));
    expect(next.lists).toEqual([list]);
    // What somebody has removed from the texts does not come back.
    expect(next.phrases?.map(({ name }) => name)).toEqual(['Milk']);
    expect(other.phrases).toEqual(next.phrases);
    expect(next.deletions?.map(({ id }) => id)).toContain('gone');
  });

  it('can begin with a template of the user', () => {
    const template = {
      id: 't',
      title: 'Camping',
      items: ['Tent'],
      createdAt: at(1),
      updatedAt: at(2),
    };
    expect(checkTemplate({ ...template, title: ' Camping ' })).toEqual({ value: template });
    expect(checkTemplate({ ...template, items: [] })).toHaveProperty('problem');
    const file = writeBackup({ createdAt: at(3), data: data([], { templates: [template] }) });
    expect(JSON.parse(file)).toHaveProperty('schemaVersion', 7);
    const read = readBackup(engine, file);
    expect('backup' in read && read.backup.data.templates).toEqual([template]);
    const change = exchangeChange(data([]), data([], { templates: [template] }), new Map(), at(4));
    expect(applyChange(data([]), change).templates).toEqual([template]);
  });

  it('keeps days of fasting without a date', () => {
    const owed = { id: 'fasts-owed', count: 5, createdAt: at(1), updatedAt: at(2) } as const;
    const file = writeBackup({ createdAt: at(3), data: data([], { fasts: [owed] }) });
    const read = readBackup(engine, file);
    expect('backup' in read && read.backup.data.fasts).toEqual([owed]);
    for (const count of [0, 1.5, 3001, '5']) {
      const broken = file.replace('"count": 5', `"count": ${JSON.stringify(count)}`);
      expect(readBackup(engine, broken)).toEqual({ problem: 'invalid-entry' });
    }
  });

  it('keeps what was fasted, for older apps to refuse', () => {
    const fast = {
      id: 'fast-2027-02-08',
      date: '2027-02-08',
      state: 'missed' as const,
      madeUp: '2027-03-20',
      createdAt: at(1),
      updatedAt: at(2),
    };
    expect(checkFast(engine, { ...fast, more: 1 })).toEqual({ value: fast });
    // Only a missed day can be made up.
    const fasted = checkFast(engine, { ...fast, state: 'fasted' });
    expect('value' in fasted && 'madeUp' in fasted.value).toBe(false);
    for (const wrong of [{ id: 'x' }, { state: 'x' }, { date: '2027-02-30' }, { madeUp: 'x' }]) {
      expect(checkFast(engine, { ...fast, ...wrong })).toHaveProperty('problem');
    }
    const file = writeBackup({ createdAt: at(3), data: data([], { fasts: [fast] }) });
    expect(JSON.parse(file)).toHaveProperty('schemaVersion', 8);
    const read = readBackup(engine, file);
    expect('backup' in read && read.backup.data.fasts).toEqual([fast]);

    const older = { ...fast, state: 'fasted' as const, updatedAt: at(1) };
    const change = exchangeChange(
      data([], { fasts: [older] }),
      data([], { fasts: [fast] }),
      new Map(),
      at(4),
    );
    expect(applyChange(data([], { fasts: [older] }), change).fasts).toEqual([fast]);
  });
});
