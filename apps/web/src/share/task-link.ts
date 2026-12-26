import { checkTask, checkTaskList, isoToDay, type Task } from '@rojan/event-engine';
import type { Locale } from '@rojan/localization';
import { engine } from '../calendar';
import { addressOf, decode, MOST } from './link';

const VERSION = 1;
/** Tells it from an event. */
const KIND = 'tasks';
const MOST_TASKS = 100;

/** What another person needs. Reminders are only for this device. */
function short({ title, due, time, recurrence, notes, steps = [] }: Task) {
  const ticked = steps.flatMap(({ done }, i) => (done ? [i] : []));
  return {
    t: title,
    ...(due ? { d: due } : {}),
    ...(time ? { h: [time.at, time.zone] } : {}),
    ...(recurrence ? { r: recurrence } : {}),
    ...(notes ? { n: notes } : {}),
    ...(steps.length > 0 ? { s: steps.map(({ text }) => text) } : {}),
    ...(ticked.length > 0 ? { x: ticked } : {}),
  };
}

export interface TaskCopy {
  /** The list they came from; missing for a single task. */
  readonly name?: string | undefined;
  readonly tasks: readonly Task[];
}
export interface TaskLink {
  readonly url: string;
  readonly withoutNotes: boolean;
  /** How many tasks did not fit into the link. */
  readonly left: number;
  /** Some apps cut such an address. Only a single task can lead to one. */
  readonly tooLong: boolean;
}

export function linkToTasks({ name, tasks }: TaskCopy, locale: Locale): TaskLink {
  const all = tasks.slice(0, MOST_TASKS).map(short);
  const address = (list: readonly object[]) =>
    addressOf({ v: VERSION, k: KIND, ...(name ? { l: name } : {}), i: list }, locale);
  const full = address(all);
  const left = tasks.length - all.length;
  if (full.length <= MOST) return { url: full, withoutNotes: false, left, tooLong: false };
  const plain = all.map(({ n: _, ...task }) => task);
  const withoutNotes = all.some(({ n }) => n);
  // One task is never left out, however long it is.
  let count = plain.length;
  while (count > 1 && address(plain.slice(0, count)).length > MOST) count -= 1;
  const url = address(plain.slice(0, count));
  return { url, withoutNotes, left: tasks.length - count, tooLong: url.length > MOST };
}

/** Reads what is behind the "#". It can come from anybody, so it is checked like a file. */
export function readSharedTasks(data: string, now: string): TaskCopy | undefined {
  try {
    const { v, k, l, i } = decode(data) as Record<string, unknown>;
    if (v !== VERSION || k !== KIND || !Array.isArray(i)) return undefined;
    if (i.length === 0 || i.length > MOST_TASKS) return undefined;
    const times = { createdAt: now, updatedAt: now };
    const tasks: Task[] = [];
    for (const entry of i as Record<string, unknown>[]) {
      const { t, d, h, r, n, s = [], x = [] } = entry;
      const [at, zone] = Array.isArray(h) ? (h as unknown[]) : [];
      const checked = checkTask(engine, {
        id: crypto.randomUUID(),
        title: t,
        due: d,
        ...(h === undefined ? {} : { time: { at, zone } }),
        recurrence: r,
        notes: n,
        steps: (s as unknown[]).map((text, index) => ({
          id: crypto.randomUUID(),
          text,
          done: (x as unknown[]).includes(index),
        })),
        ...times,
      });
      if ('problem' in checked) return undefined;
      tasks.push(checked.value);
    }
    if (l === undefined) return tasks.length === 1 ? { tasks } : undefined;
    const list = checkTaskList({ id: 'x', name: l, ...times });
    return 'value' in list ? { name: list.value.name, tasks } : undefined;
  } catch {
    // Cut off, or not a link of Rojan.
    return undefined;
  }
}

/** What stays the same while somebody works on a task: no ticks, and of a series only its rule. */
function lasting(task: Task): string {
  const { t, d, h, r, n, s } = short(task);
  if (!r || !d) return JSON.stringify([t, d, h, n, s]);
  const { frequency, interval, calendar, anchor, position, week } = r;
  const day = {
    daily: 0,
    weekly: week?.days ?? engine.weekday(isoToDay(engine, d)),
    monthly: position ?? anchor.day,
    yearly: [anchor.month, position ?? anchor.day],
  }[frequency];
  return JSON.stringify([t, h, n, s, frequency, interval, calendar, day]);
}

/** Those that somebody does not have yet. What was done without a day can be wanted again. */
export const newTasks = (shared: readonly Task[], own: readonly Task[]): readonly Task[] => {
  const known = new Set(own.filter(({ doneAt, due }) => !doneAt || due).map(lasting));
  return shared.filter((task) => !known.has(lasting(task)));
};
