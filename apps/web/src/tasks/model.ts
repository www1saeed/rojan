import type { DayNumber } from '@rojan/calendar-core';
import {
  dayToIso,
  fromInstant,
  isoToDay,
  type PersonalChange,
  type PersonalData,
  type PersonalEvent,
  type Step,
  type Task,
} from '@rojan/event-engine';
import { engine } from '../calendar';
import { parseQuick } from '../quick/parse';
import type { Settings } from '../settings';

const PREFIX = 'task:';
export const isTaskEvent = ({ id }: PersonalEvent): boolean => id.startsWith(PREFIX);
export const taskOf = ({ id }: PersonalEvent, { tasks = [] }: PersonalData): Task | undefined =>
  tasks.find((task) => PREFIX + task.id === id);

/**
 * Open tasks with a day look like events to the views and to the reminders. They are never stored in
 * this form.
 */
export const taskEvents = (tasks: readonly Task[] = []): readonly PersonalEvent[] =>
  tasks.flatMap((task) => {
    const { id, title, due, time, reminder, doneAt, createdAt, updatedAt } = task;
    if (!due || doneAt) return [];
    return {
      id: PREFIX + id,
      title,
      startDate: due,
      endDate: due,
      ...(time ? { time: { start: time.at, end: time.at, zone: time.zone } } : {}),
      ...(reminder === undefined ? {} : { reminders: [reminder] }),
      createdAt,
      updatedAt,
    };
  });

export const GROUPS = ['overdue', 'today', 'coming', 'undated'] as const;
export type Group = (typeof GROUPS)[number];

export const dayOf = ({ due }: Task): DayNumber | undefined =>
  due ? isoToDay(engine, due) : undefined;

function groupOf(task: Task, today: DayNumber): Group {
  const day = dayOf(task);
  if (day === undefined) return 'undated';
  return day < today ? 'overdue' : day === today ? 'today' : 'coming';
}

export const overdueCount = (tasks: readonly Task[] = [], today: DayNumber): number =>
  tasks.filter((task) => !task.doneAt && groupOf(task, today) === 'overdue').length;

const byDay = (a: Task, b: Task): number =>
  (a.due ?? '').localeCompare(b.due ?? '') ||
  (a.time?.at ?? '').localeCompare(b.time?.at ?? '') ||
  a.createdAt.localeCompare(b.createdAt);

/** Open tasks in their groups, and what is done, the latest first. */
export function sorted(tasks: readonly Task[], today: DayNumber) {
  const open = tasks.filter(({ doneAt }) => !doneAt).sort(byDay);
  return {
    open: GROUPS.map((group) => ({
      group,
      tasks: open.filter((task) => groupOf(task, today) === group),
    })).filter(({ tasks }) => tasks.length > 0),
    done: tasks.filter(({ doneAt }) => doneAt).sort((a, b) => b.doneAt!.localeCompare(a.doneAt!)),
  };
}

const put = (task: Task): PersonalChange => ({ tasks: { put: [task] } });

export function withDone({ doneAt: _, ...task }: Task, done: boolean, now: string): PersonalChange {
  return put({ ...task, ...(done ? { doneAt: now } : {}), updatedAt: now });
}

export const withStep = (task: Task, id: string, done: boolean, now: string): PersonalChange =>
  put({
    ...task,
    steps: (task.steps ?? []).map((step) => (step.id === id ? { ...step, done } : step)),
    updatedAt: now,
  });

/** Its tasks stay, without a list. */
export function withoutList(
  { tasks = [] }: PersonalData,
  listId: string,
  now: string,
): PersonalChange {
  return {
    lists: { remove: [listId] },
    tasks: {
      put: tasks
        .filter((task) => task.listId === listId)
        .map(({ listId: _, ...task }) => ({ ...task, updatedAt: now })),
    },
  };
}

export const newSteps = (texts: readonly string[]): Step[] =>
  texts
    .map((text) => text.replace(/^\s*(?:[-*•☐☑✓]|\d+[.)])\s+/u, '').trim())
    .filter((text) => text !== '')
    .map((text) => ({ id: crypto.randomUUID(), text: text.slice(0, 300), done: false }));

/** "Buy a gift on Friday at 5pm": a day and a time in the text become those of the task. */
export function readTask(
  input: string,
  settings: Settings,
  { today, now, zone }: { today: DayNumber; now: number; zone: string },
): Pick<Task, 'title' | 'due' | 'time' | 'reminder'> {
  const [hours = 0, minutes = 0] = fromInstant(now, zone).time.split(':').map(Number);
  const { title, day, time, frequency, lastDay } = parseQuick(input, {
    today,
    minute: hours * 60 + minutes,
    calendar: settings.primary,
    weekStart: settings.weekStart,
  });
  // Tasks neither repeat nor last for days, so nothing is taken out of such a text.
  if (day === undefined || !title || frequency || (lastDay !== undefined && lastDay !== day)) {
    return { title: input.trim() };
  }
  return {
    title,
    due: dayToIso(engine, day),
    ...(time ? { time: { at: time.start, zone }, reminder: 0 } : {}),
  };
}
