import type { DayNumber } from '@rojan/calendar-core';
import { checkEvent, dayToIso, type PersonalEvent } from '@rojan/event-engine';
import { engine } from '../calendar';
import { eveningOfFires, type Nowruz } from './model';

/** What many families do, with the days before 1 Farvardin when it is time. Only a suggestion. */
const TASKS = {
  cleaning: 28,
  clothes: 21,
  gifts: 18,
  sabzeh: 14,
  money: 12,
  sweets: 10,
  // On the day before the evening of the fires, see below
  wood: 0,
  haftSin: 7,
  flowers: 4,
  eggs: 2,
  table: 1,
  // After the beginning; the picnic is on the thirteenth day
  visits: -1,
  picnic: -11,
} as const;
export type TaskId = keyof typeof TASKS;
export const TASK_IDS = Object.keys(TASKS) as TaskId[];
export const isTask = (id: string): id is TaskId => Object.hasOwn(TASKS, id);

export interface OwnTask {
  readonly id: string;
  readonly text: string;
}
/** What the user has done and changed. It is part of the settings, and so of the backup. */
export interface NowruzList {
  /** The Persian year that the ticks are for. For the next one, everything begins again. */
  readonly year: number;
  readonly done: readonly string[];
  /** Suggestions that the user does not need. */
  readonly hidden: readonly TaskId[];
  readonly own: readonly OwnTask[];
}
export const EMPTY_LIST: NowruzList = { year: 0, done: [], hidden: [], own: [] };
export const MOST_OWN = 50;
export const LONGEST_TASK = 120;

/** Accepts stored data of any shape. */
export function parseList(value: unknown): NowruzList {
  if (typeof value !== 'object' || value === null) return EMPTY_LIST;
  const { year, done, hidden, own } = value as Record<string, unknown>;
  const list = (items: unknown): readonly unknown[] => (Array.isArray(items) ? items : []);
  const ids = new Set<string>();
  return {
    year: typeof year === 'number' && Number.isInteger(year) ? year : 0,
    done: list(done)
      .filter((id) => typeof id === 'string')
      .slice(0, 200),
    hidden: list(hidden).filter((id): id is TaskId => typeof id === 'string' && isTask(id)),
    own: list(own)
      .filter((item): item is OwnTask => {
        const { id, text } = (item ?? {}) as Partial<Record<keyof OwnTask, unknown>>;
        if (typeof id !== 'string' || typeof text !== 'string') return false;
        // The same ID twice would tick both.
        if (id === '' || isTask(id) || ids.has(id) || text.trim() === '') return false;
        ids.add(id);
        return true;
      })
      .slice(0, MOST_OWN)
      .map(({ id, text }) => ({ id: id.slice(0, 64), text: text.slice(0, LONGEST_TASK) })),
  };
}

/** The list as it is for one year. */
export const listFor = (list: NowruzList, year: number): NowruzList =>
  list.year === year ? list : { ...list, year, done: [] };

export interface Task {
  readonly id: string;
  /** Missing for an own task: it has no day of its own. */
  readonly day?: DayNumber;
  readonly text?: string;
  readonly done: boolean;
}

/** The suggestions by their days, and then what the user has added. */
export function tasksOf(stored: NowruzList, { year, day }: Pick<Nowruz, 'year' | 'day'>): Task[] {
  const { done, hidden, own } = listFor(stored, year);
  const dayFor = (id: TaskId) => {
    if (id === 'wood') return eveningOfFires(day) - 1;
    return day - TASKS[id];
  };
  return [
    ...TASK_IDS.filter((id) => !hidden.includes(id))
      .map((id) => ({ id, day: dayFor(id), done: done.includes(id) }))
      .sort((a, b) => a.day - b.day),
    ...own.map(({ id, text }) => ({ id, text, done: done.includes(id) })),
  ];
}

export const withDone = (list: NowruzList, id: string, done: boolean): NowruzList => ({
  ...list,
  done: done
    ? [...list.done.filter((other) => other !== id), id]
    : list.done.filter((x) => x !== id),
});

export const eventIdOf = (year: number, id: string): string => `nowruz-${year}-${id}`;

/** A reminder is one of the user's events, at nine o'clock on the day. */
export function taskEvent(
  id: string,
  { title, day, year, now }: { title: string; day: DayNumber; year: number; now: string },
): PersonalEvent {
  const date = dayToIso(engine, day);
  const checked = checkEvent(engine, {
    id: eventIdOf(year, id),
    title,
    startDate: date,
    endDate: date,
    reminders: [-540],
    createdAt: now,
    updatedAt: now,
  });
  if ('problem' in checked) throw new Error(`${id}: ${checked.problem}`);
  return checked.value;
}
