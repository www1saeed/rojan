import { CALENDAR_KINDS, type CalendarEngine, type Weekday } from '@rojan/calendar-core';
import { dayOfPosition } from './occurrences';
import { isoToDay, isTimeZone } from './time';
import {
  CATEGORY_COLORS,
  DAY_MINUTES,
  FREQUENCIES,
  MAX_REMINDERS,
  MAX_REMINDER_MINUTES,
  MISSING_DAY_POLICIES,
  MONTH_POSITIONS,
  type Category,
  type PersonalEvent,
  type Recurrence,
  PERSON_KINDS,
  type Person,
  type Deletion,
  type FastRecord,
  fastId,
  MOST_OWED,
  OWED_ID,
  MAX_STEPS,
  type Step,
  type Task,
  type TaskList,
  type Template,
} from './types';

export type Problem =
  | 'malformed'
  | 'title'
  | 'text-length'
  | 'date'
  | 'end-before-start'
  | 'time'
  | 'time-zone'
  | 'interval'
  | 'count'
  | 'until'
  | 'recurrence'
  | 'reminder';

export type Checked<T> = { readonly value: T } | { readonly problem: Problem };

export const MAX_GROUP = 60;
const MAX_TITLE = 300;
const MAX_TEXT = 20_000;
/** Imported events keep the ID of the other calendar, which can be long. */
const MAX_ID = 1000;
const MAX_INTERVAL = 999;
const MAX_COUNT = 9999;
const WEEKDAYS: readonly Weekday[] = [0, 1, 2, 3, 4, 5, 6];

class Rejected extends Error {
  constructor(readonly problem: Problem) {
    super(problem);
  }
}

type Fields = Record<string, unknown>;
function fields(value: unknown, problem: Problem): Fields {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Rejected(problem);
  }
  return value as Fields;
}
function text(value: unknown, problem: Problem, max = 200): string {
  if (typeof value !== 'string' || value.trim() === '') throw new Rejected(problem);
  if (value.length > max) throw new Rejected('text-length');
  return value;
}
function integer(value: unknown, min: number, max: number, problem: Problem): number {
  if (!Number.isInteger(value) || (value as number) < min || (value as number) > max) {
    throw new Rejected(problem);
  }
  return value as number;
}
function oneOf<T>(value: unknown, allowed: readonly T[], problem: Problem): T {
  if (!allowed.includes(value as T)) throw new Rejected(problem);
  return value as T;
}
function matching(value: unknown, pattern: RegExp, problem: Problem): string {
  if (typeof value !== 'string' || !pattern.test(value)) throw new Rejected(problem);
  return value;
}
const isEmpty = (value: unknown): boolean => value === undefined || value === '';

function check<T>(read: () => T): Checked<T> {
  try {
    return { value: read() };
  } catch (error) {
    if (error instanceof Rejected) return { problem: error.problem };
    throw error;
  }
}

/**
 * Checks data of unknown origin and copies the known fields only. Used for input, for stored records
 * and for backups, so that everything behind it can rely on valid events.
 */
export function checkEvent(engine: CalendarEngine, input: unknown): Checked<PersonalEvent> {
  const date = (value: unknown, problem: Problem): string => {
    const iso = matching(value, /^\d{4}-\d{2}-\d{2}$/, problem);
    try {
      isoToDay(engine, iso);
    } catch {
      throw new Rejected(problem);
    }
    return iso;
  };

  const recurrence = (value: unknown, startDate: string): Recurrence => {
    const f = fields(value, 'recurrence');
    const anchor = fields(f.anchor, 'recurrence');
    const calendar = oneOf(f.calendar, CALENDAR_KINDS, 'recurrence');
    const years = engine.yearRange(calendar);
    const end = f.end === undefined ? undefined : fields(f.end, 'recurrence');
    if (!Array.isArray(f.removed)) throw new Rejected('recurrence');
    const frequency = oneOf(f.frequency, FREQUENCIES, 'recurrence');

    let week: Recurrence['week'];
    if (f.week !== undefined) {
      const w = fields(f.week, 'recurrence');
      const listed = w.days;
      if (frequency !== 'weekly' || !Array.isArray(listed)) throw new Rejected('recurrence');
      const days = WEEKDAYS.filter((weekday) => listed.includes(weekday));
      const startWeekday = engine.weekday(isoToDay(engine, startDate));
      if (days.length !== listed.length || !days.includes(startWeekday)) {
        throw new Rejected('recurrence');
      }
      const start = oneOf(w.start, WEEKDAYS, 'recurrence');
      // A single day needs no pattern.
      if (days.length > 1) week = { days, start };
    }
    let position: Recurrence['position'];
    if (f.position !== undefined) {
      const p = fields(f.position, 'recurrence');
      if (frequency !== 'monthly' && frequency !== 'yearly') throw new Rejected('recurrence');
      position = {
        nth: oneOf(p.nth, MONTH_POSITIONS, 'recurrence'),
        weekday: oneOf(p.weekday, WEEKDAYS, 'recurrence'),
      };
    }
    const result: Recurrence = {
      frequency,
      interval: integer(f.interval, 1, MAX_INTERVAL, 'interval'),
      calendar,
      anchor: {
        year: integer(anchor.year, years.first, years.last, 'date'),
        month: integer(anchor.month, 1, 12, 'recurrence'),
        // A corrected lunar month may have lost its 30th day, so only the upper limit is checked.
        day: integer(anchor.day, 1, calendar === 'lunar-hijri' ? 30 : 31, 'recurrence'),
      },
      missingDay: oneOf(f.missingDay, MISSING_DAY_POLICIES, 'recurrence'),
      ...(week ? { week } : {}),
      ...(position ? { position } : {}),
      removed: f.removed.map((step) => integer(step, 0, 1_000_000, 'recurrence')),
    };
    if (position) {
      const first = isoToDay(engine, startDate);
      const { year, month } = result.anchor;
      // A corrected lunar month moves the day, but not its weekday.
      const fits =
        calendar === 'lunar-hijri'
          ? engine.weekday(first) === position.weekday
          : dayOfPosition(engine, calendar, year, month, position) === first;
      if (!fits) throw new Rejected('recurrence');
    }
    if (!end) return result;
    if ('count' in end)
      return { ...result, end: { count: integer(end.count, 1, MAX_COUNT, 'count') } };
    const until = date(end.until, 'until');
    if (until < startDate) throw new Rejected('until');
    return { ...result, end: { until } };
  };

  return check(() => {
    const f = fields(input, 'malformed');
    const startDate = date(f.startDate, 'date');
    const endDate = date(f.endDate, 'date');
    if (endDate < startDate) throw new Rejected('end-before-start');

    let time: PersonalEvent['time'];
    if (f.time !== undefined) {
      const t = fields(f.time, 'time');
      const clock = /^([01]\d|2[0-3]):[0-5]\d$/;
      time = {
        start: matching(t.start, clock, 'time'),
        end: matching(t.end, clock, 'time'),
        zone: text(t.zone, 'time-zone'),
      };
      if (!isTimeZone(time.zone)) throw new Rejected('time-zone');
      if (startDate === endDate && time.end < time.start) throw new Rejected('end-before-start');
    }
    const reminders = (value: unknown): number[] => {
      if (!Array.isArray(value) || value.length > MAX_REMINDERS) throw new Rejected('reminder');
      // Only an all-day event can have a reminder after its start: at a time on the day itself.
      const min = time ? 0 : 1 - DAY_MINUTES;
      const minutes = value.map((v) => integer(v, min, MAX_REMINDER_MINUTES, 'reminder'));
      return [...new Set(minutes)].sort((a, b) => b - a);
    };
    const series = f.recurrence === undefined ? undefined : recurrence(f.recurrence, startDate);
    const person = (value: unknown): Person => {
      const p = fields(value, 'malformed');
      if (time || series?.frequency !== 'yearly' || series.interval !== 1 || series.position) {
        throw new Rejected('recurrence');
      }
      return {
        kind: oneOf(p.kind, PERSON_KINDS, 'malformed'),
        yearKnown: oneOf(p.yearKnown, [true, false], 'malformed'),
        ...(isEmpty(p.group) ? {} : { group: text(p.group, 'malformed', MAX_GROUP).trim() }),
      };
    };
    return {
      id: text(f.id, 'malformed', MAX_ID),
      title: text(f.title, 'title', MAX_TITLE).trim(),
      ...(isEmpty(f.description)
        ? {}
        : { description: text(f.description, 'malformed', MAX_TEXT) }),
      ...(isEmpty(f.location) ? {} : { location: text(f.location, 'malformed', MAX_TEXT) }),
      ...(isEmpty(f.categoryId) ? {} : { categoryId: text(f.categoryId, 'malformed') }),
      startDate,
      endDate,
      ...(time ? { time } : {}),
      ...(series ? { recurrence: series } : {}),
      ...(f.person === undefined ? {} : { person: person(f.person) }),
      ...(f.reminders === undefined || (Array.isArray(f.reminders) && f.reminders.length === 0)
        ? {}
        : { reminders: reminders(f.reminders) }),
      createdAt: timestamp(f.createdAt),
      updatedAt: timestamp(f.updatedAt),
    };
  });
}

const timestamp = (value: unknown): string => {
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
    throw new Rejected('malformed');
  }
  return new Date(value).toISOString();
};

export const checkTask = (engine: CalendarEngine, input: unknown): Checked<Task> =>
  check(() => {
    const f = fields(input, 'malformed');
    let due: string | undefined;
    if (!isEmpty(f.due)) {
      due = matching(f.due, /^\d{4}-\d{2}-\d{2}$/, 'date');
      try {
        isoToDay(engine, due);
      } catch {
        throw new Rejected('date');
      }
    }
    let time: Task['time'];
    if (due && f.time !== undefined) {
      const t = fields(f.time, 'time');
      time = {
        at: matching(t.at, /^([01]\d|2[0-3]):[0-5]\d$/, 'time'),
        zone: text(t.zone, 'time-zone'),
      };
      if (!isTimeZone(time.zone)) throw new Rejected('time-zone');
    }
    const reminder =
      due && f.reminder !== undefined
        ? integer(f.reminder, time ? 0 : 1 - DAY_MINUTES, MAX_REMINDER_MINUTES, 'reminder')
        : undefined;
    let recurrence: Task['recurrence'];
    if (due && f.recurrence !== undefined) {
      const { createdAt, updatedAt } = f;
      const event = { id: 'x', title: 'x', startDate: due, endDate: due, createdAt, updatedAt };
      const checked = checkEvent(engine, { ...event, recurrence: f.recurrence });
      if ('problem' in checked) throw new Rejected(checked.problem);
      recurrence = checked.value.recurrence;
    }
    const listed = f.steps === undefined ? [] : f.steps;
    if (!Array.isArray(listed) || listed.length > MAX_STEPS) throw new Rejected('malformed');
    const steps = listed.map((step): Step => {
      const s = fields(step, 'malformed');
      return {
        id: text(s.id, 'malformed'),
        text: text(s.text, 'title', MAX_TITLE).trim(),
        done: oneOf(s.done, [true, false], 'malformed'),
      };
    });
    if (new Set(steps.map(({ id }) => id)).size !== steps.length) throw new Rejected('malformed');
    return {
      id: text(f.id, 'malformed', MAX_ID),
      title: text(f.title, 'title', MAX_TITLE).trim(),
      ...(isEmpty(f.notes) ? {} : { notes: text(f.notes, 'malformed', MAX_TEXT) }),
      ...(isEmpty(f.listId) ? {} : { listId: text(f.listId, 'malformed') }),
      ...(due ? { due } : {}),
      ...(time ? { time } : {}),
      ...(reminder === undefined ? {} : { reminder }),
      ...(recurrence ? { recurrence } : {}),
      ...(steps.length > 0 ? { steps } : {}),
      ...(isEmpty(f.doneAt) ? {} : { doneAt: timestamp(f.doneAt) }),
      createdAt: timestamp(f.createdAt),
      updatedAt: timestamp(f.updatedAt),
    };
  });

export const checkTaskList = (input: unknown): Checked<TaskList> =>
  check(() => {
    const f = fields(input, 'malformed');
    return {
      id: text(f.id, 'malformed'),
      name: text(f.name, 'title', MAX_TITLE).trim(),
      createdAt: timestamp(f.createdAt),
      updatedAt: timestamp(f.updatedAt),
    };
  });

export const checkTemplate = (input: unknown): Checked<Template> =>
  check(() => {
    const f = fields(input, 'malformed');
    if (!Array.isArray(f.items) || f.items.length === 0 || f.items.length > MAX_STEPS) {
      throw new Rejected('malformed');
    }
    return {
      id: text(f.id, 'malformed'),
      title: text(f.title, 'title', MAX_TITLE).trim(),
      items: f.items.map((item) => text(item, 'title', MAX_TITLE).trim()),
      createdAt: timestamp(f.createdAt),
      updatedAt: timestamp(f.updatedAt),
    };
  });

export const checkFast = (engine: CalendarEngine, input: unknown): Checked<FastRecord> =>
  check((): FastRecord => {
    const f = fields(input, 'malformed');
    if (f.id === OWED_ID) {
      return {
        id: OWED_ID,
        count: integer(f.count, 1, MOST_OWED, 'malformed'),
        createdAt: timestamp(f.createdAt),
        updatedAt: timestamp(f.updatedAt),
      };
    }
    const day = (value: unknown): string => {
      const iso = matching(value, /^\d{4}-\d{2}-\d{2}$/, 'malformed');
      try {
        isoToDay(engine, iso);
      } catch {
        throw new Rejected('malformed');
      }
      return iso;
    };
    const date = day(f.date);
    const state = oneOf(f.state, ['fasted', 'missed'] as const, 'malformed');
    if (f.id !== fastId(date)) throw new Rejected('malformed');
    return {
      id: fastId(date),
      date,
      state,
      ...(state === 'missed' && f.madeUp !== undefined ? { madeUp: day(f.madeUp) } : {}),
      createdAt: timestamp(f.createdAt),
      updatedAt: timestamp(f.updatedAt),
    };
  });

export const checkDeletion = (input: unknown): Checked<Deletion> =>
  check(() => {
    const f = fields(input, 'malformed');
    if (typeof f.deletedAt !== 'string' || Number.isNaN(Date.parse(f.deletedAt))) {
      throw new Rejected('malformed');
    }
    return {
      id: text(f.id, 'malformed', MAX_ID),
      deletedAt: new Date(f.deletedAt).toISOString(),
    };
  });

export const checkCategory = (input: unknown): Checked<Category> =>
  check(() => {
    const f = fields(input, 'malformed');
    return {
      id: text(f.id, 'malformed'),
      name: text(f.name, 'title', MAX_TITLE).trim(),
      color: oneOf(f.color, CATEGORY_COLORS, 'malformed'),
    };
  });
