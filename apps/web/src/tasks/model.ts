import type { DayNumber } from '@rojan/calendar-core';
import {
  dayToIso,
  fromInstant,
  firstDayOf,
  isoToDay,
  nextOf,
  type PersonalChange,
  type PersonalData,
  type PersonalEvent,
  type PersonalOccurrence,
  type Recurrence,
  type Step,
  type Task,
} from '@rojan/event-engine';
import { engine } from '../calendar';
import { buildEvent, newDraft } from '../event-draft';
import { parseQuick, type QuickEntry } from '../quick/parse';
import type { Settings } from '../settings';

const PREFIX = 'task:';
export const isTaskEvent = ({ id }: PersonalEvent): boolean => id.startsWith(PREFIX);
export const taskOf = (
  { id }: Pick<PersonalEvent, 'id'>,
  { tasks = [] }: PersonalData,
): Task | undefined => tasks.find((task) => PREFIX + task.id === id);

/**
 * Open tasks with a day look like events to the views and to the reminders. They are never stored in
 * this form.
 */
export const taskEvents = (tasks: readonly Task[] = []): readonly PersonalEvent[] =>
  tasks.flatMap((task) => {
    const { id, title, due, time, reminder, recurrence, doneAt, createdAt, updatedAt } = task;
    if (!due || doneAt) return [];
    return {
      id: PREFIX + id,
      title,
      startDate: due,
      endDate: due,
      ...(time ? { time: { start: time.at, end: time.at, zone: time.zone } } : {}),
      ...(reminder === undefined ? {} : { reminders: [reminder] }),
      // Later ones are shown and reminded of even if this one is still open.
      ...(recurrence ? { recurrence } : {}),
      createdAt,
      updatedAt,
    };
  });

/**
 * Whether a reminder was for this occurrence. Ticking off a repeating task renumbers the steps after it,
 * but there is only one on a day.
 */
export const isRemindedOf = (
  { event, step, firstDay }: Pick<PersonalOccurrence, 'event' | 'step' | 'firstDay'>,
  reminder: { readonly step: number; readonly day: DayNumber },
): boolean => (isTaskEvent(event) ? firstDay === reminder.day : step === reminder.step);

export const GROUPS = ['overdue', 'today', 'coming', 'undated'] as const;
export type Group = (typeof GROUPS)[number];

export function dayOf({ due, recurrence }: Pick<Task, 'due' | 'recurrence'>) {
  if (!due) return undefined;
  if (!recurrence) return isoToDay(engine, due);
  // A corrected lunar month moves the day.
  const times = { createdAt: '', updatedAt: '' };
  return firstDayOf(engine, {
    id: '',
    title: '',
    startDate: due,
    endDate: due,
    recurrence,
    ...times,
  });
}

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

/** How often a repeating task stays in the list of what is done. */
const MOST_DONE = 30;

interface Moment {
  /** UTC timestamp. */
  readonly now: string;
  readonly today: DayNumber;
  /** For a repeating task: up to this day, everything is done. Otherwise only what is open first. */
  readonly day?: DayNumber;
}

/** The task as it is after its next day has been reached; undefined if there is none. */
function moved(task: Task, { now, today, day = -Infinity }: Moment): Task | undefined {
  const { due, recurrence, steps } = task;
  if (!due || !recurrence) return undefined;
  // What was missed before today does not have to be made up for.
  const next = nextOf(engine, due, recurrence, Math.max(dayOf(task)!, day, today - 1));
  return (
    next && {
      ...task,
      due: dayToIso(engine, next.day),
      recurrence: next.recurrence,
      ...(steps ? { steps: steps.map((step) => ({ ...step, done: false })) } : {}),
      updatedAt: now,
    }
  );
}

/** Ticks a task off or opens it again. One that repeats goes on, and leaves a copy that is done. */
export function withDone(
  { doneAt: _, ...task }: Task,
  done: boolean,
  { tasks = [] }: PersonalData,
  moment: Moment,
): PersonalChange {
  const { now } = moment;
  const next = done ? moved(task, moment) : undefined;
  if (!next) return put({ ...task, ...(done ? { doneAt: now } : {}), updatedAt: now });
  const { recurrence: _rule, ...once } = task;
  // The same on every device, so that two that tick it off do not leave two copies.
  const copy = { ...once, id: `${task.id}@${task.due}`, doneAt: now, updatedAt: now };
  const remove = tasks
    .filter(({ id, doneAt }) => doneAt && id !== copy.id && id.startsWith(`${task.id}@`))
    .sort((a, b) => b.doneAt!.localeCompare(a.doneAt!))
    .slice(MOST_DONE - 1)
    .map(({ id }) => id);
  return { tasks: { put: [next, copy], ...(remove.length > 0 ? { remove } : {}) } };
}

/** Leaves out the open day of a repeating task; undefined if it is the last one. */
export function withoutThisTime(task: Task, moment: Moment): PersonalChange | undefined {
  const next = moved(task, moment);
  return next && put(next);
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
): Pick<Task, 'title' | 'due' | 'time' | 'reminder' | 'recurrence'> {
  const [hours = 0, minutes = 0] = fromInstant(now, zone).time.split(':').map(Number);
  const found = parseQuick(input, {
    today,
    minute: hours * 60 + minutes,
    calendar: settings.primary,
    weekStart: settings.weekStart,
  });
  const { title, day, time, lastDay } = found;
  // Tasks do not last for days, so nothing is taken out of such a text.
  if (day === undefined || !title || (lastDay !== undefined && lastDay !== day)) {
    return { title: input.trim() };
  }
  const recurrence = ruleOf(found, day, settings);
  return {
    title,
    due: dayToIso(engine, day),
    ...(time ? { time: { at: time.start, zone }, reminder: 0 } : {}),
    ...(recurrence ? { recurrence } : {}),
  };
}

/** The repetition of a text, if there is one. */
export function ruleOf(
  { frequency, monthDay = 'date', weekdays = [], calendar }: QuickEntry,
  day: DayNumber,
  { weekStart }: Settings,
): Recurrence | undefined {
  if (!frequency) return undefined;
  const draft = {
    ...newDraft(day, { calendar, zone: 'UTC', number: String, weekStart }),
    title: '-',
    frequency,
    monthDay,
    otherWeekdays: weekdays.filter((weekday) => weekday !== engine.weekday(day)),
  };
  const built = buildEvent(draft, { id: '-', now: new Date(0).toISOString() });
  return 'value' in built ? built.value.recurrence : undefined;
}
