import type { CalendarKind, DayNumber, Weekday } from '@rojan/calendar-core';
import {
  allDayReminder,
  checkEvent,
  DAY_MINUTES,
  dayToIso,
  firstDayOf,
  isoToDay,
  minutesToClock,
  type Checked,
  type Frequency,
  type MissingDayPolicy,
  type MonthPosition,
  type PersonalEvent,
} from '@rojan/event-engine';
import { parseInteger } from '@rojan/localization';
import { engine } from './calendar';

/** A date while it is being typed. */
export interface DateFields {
  readonly year: string;
  readonly month: number;
  readonly day: string;
}

type FormatNumber = (value: number) => string;

export function dateFields(
  dayNumber: DayNumber,
  calendar: CalendarKind,
  number: FormatNumber,
): DateFields {
  const { year, month, day } = engine.fromDayNumber(dayNumber, calendar);
  return { year: number(year), month, day: number(day) };
}

/** @throws InvalidDateError, UnsupportedDateError */
export const readDate = ({ year, month, day }: DateFields, calendar: CalendarKind): DayNumber =>
  engine.toDayNumber({
    calendar,
    year: parseInteger(year) ?? Number.NaN,
    month,
    day: parseInteger(day) ?? Number.NaN,
  });

export function tryReadDate(fields: DateFields, calendar: CalendarKind): DayNumber | undefined {
  try {
    return readDate(fields, calendar);
  } catch {
    return undefined;
  }
}

/** Timed events use the minutes; all-day events use the days and the time. */
export interface ReminderDraft {
  readonly minutes: number;
  readonly days: number;
  readonly time: string;
}
export const newReminder = (): ReminderDraft => ({ minutes: 10, days: 0, time: '09:00' });

export type MonthDay = 'date' | 'nth' | 'last';

/** The state of the event form. */
export interface EventDraft {
  readonly title: string;
  readonly location: string;
  readonly description: string;
  readonly categoryId: string;
  /** Calendar in which dates are entered and repetitions are counted. */
  readonly calendar: CalendarKind;
  readonly start: DateFields;
  readonly end: DateFields;
  readonly allDay: boolean;
  readonly startTime: string;
  readonly endTime: string;
  readonly zone: string;
  readonly frequency: Frequency | 'never';
  readonly interval: string;
  readonly missingDay: MissingDayPolicy;
  /** Whether a month is counted by its days or by its weekdays, as in "the first Monday". */
  readonly monthDay: MonthDay;
  /** Weekdays of a weekly event besides the one it starts on. */
  readonly otherWeekdays: readonly Weekday[];
  readonly weekStart: Weekday;
  readonly endKind: 'never' | 'count' | 'until';
  readonly count: string;
  readonly until: DateFields;
  readonly reminders: readonly ReminderDraft[];
}

export interface DraftOptions {
  readonly calendar: CalendarKind;
  readonly zone: string;
  readonly number: FormatNumber;
  readonly weekStart: Weekday;
}

export function newDraft(
  day: DayNumber,
  { calendar, zone, number, weekStart }: DraftOptions,
): EventDraft {
  const date = dateFields(day, calendar, number);
  return {
    title: '',
    location: '',
    description: '',
    categoryId: '',
    calendar,
    start: date,
    end: date,
    allDay: true,
    startTime: '09:00',
    endTime: '10:00',
    zone,
    frequency: 'never',
    interval: number(1),
    missingDay: 'last-valid-day',
    monthDay: 'date',
    otherWeekdays: [],
    weekStart,
    endKind: 'never',
    count: number(10),
    until: date,
    reminders: [],
  };
}

/** Fills the form with an event. With a day, the draft is a single event on that day. */
export function draftOf(
  event: PersonalEvent,
  options: DraftOptions,
  onDay?: DayNumber,
): EventDraft {
  const { number } = options;
  const recurrence = onDay === undefined ? event.recurrence : undefined;
  const calendar = recurrence?.calendar ?? options.calendar;
  const start = onDay ?? firstDayOf(engine, event);
  const length = isoToDay(engine, event.endDate) - isoToDay(engine, event.startDate);
  const base = newDraft(start, { ...options, calendar });
  const end = recurrence?.end;
  return {
    ...base,
    title: event.title,
    location: event.location ?? '',
    description: event.description ?? '',
    categoryId: event.categoryId ?? '',
    reminders: (event.reminders ?? []).map((minutes) => ({
      ...newReminder(),
      ...(event.time ? { minutes } : allDayReminder(minutes)),
    })),
    end: dateFields(start + length, calendar, number),
    ...(event.time
      ? {
          allDay: false,
          startTime: event.time.start,
          endTime: event.time.end,
          zone: event.time.zone,
        }
      : {}),
    ...(recurrence
      ? {
          frequency: recurrence.frequency,
          interval: number(recurrence.interval),
          missingDay: recurrence.missingDay,
          ...(recurrence.position
            ? { monthDay: recurrence.position.nth === -1 ? ('last' as const) : ('nth' as const) }
            : {}),
        }
      : {}),
    ...(recurrence?.week
      ? {
          otherWeekdays: recurrence.week.days.filter((day) => day !== engine.weekday(start)),
          weekStart: recurrence.week.start,
        }
      : {}),
    ...(end && 'count' in end ? { endKind: 'count' as const, count: number(end.count) } : {}),
    ...(end && 'until' in end
      ? {
          endKind: 'until' as const,
          until: dateFields(isoToDay(engine, end.until), calendar, number),
        }
      : {}),
  };
}

/** Moves the end along with the start, so that the length stays the same. */
export function withStart(draft: EventDraft, start: DateFields, number: FormatNumber): EventDraft {
  const before = tryReadDate(draft.start, draft.calendar);
  const end = tryReadDate(draft.end, draft.calendar);
  const after = tryReadDate(start, draft.calendar);
  if (before === undefined || end === undefined || after === undefined || end < before) {
    return { ...draft, start };
  }
  const moved = Math.min(after + end - before, engine.range.last);
  return { ...draft, start, end: dateFields(moved, draft.calendar, number) };
}

/** Shows the same days in another calendar. Unusable input is replaced by the fallback. */
export function withCalendar(
  draft: EventDraft,
  calendar: CalendarKind,
  fallback: DayNumber,
  number: FormatNumber,
): EventDraft {
  const convert = (fields: DateFields): DateFields =>
    dateFields(tryReadDate(fields, draft.calendar) ?? fallback, calendar, number);
  return {
    ...draft,
    calendar,
    start: convert(draft.start),
    end: convert(draft.end),
    until: convert(draft.until),
  };
}

const byMonth = ({ frequency }: EventDraft): boolean =>
  frequency === 'monthly' || frequency === 'yearly';

/** The ways to name the first day within its month. Only a day of the last week can be "the last Monday". */
export function monthPositions({
  start,
  calendar,
}: EventDraft): Partial<Record<Exclude<MonthDay, 'date'>, MonthPosition>> {
  const first = tryReadDate(start, calendar);
  if (first === undefined) return {};
  const weekday = engine.weekday(first);
  const { year, month, day } = engine.fromDayNumber(first, calendar);
  const nth = Math.ceil(day / 7) as MonthPosition['nth'];
  return {
    nth: { nth, weekday },
    ...(day + 7 > engine.monthLength(calendar, year, month) ? { last: { nth: -1, weekday } } : {}),
  };
}

/** The chosen way, or the next best one if the first day was moved. */
export function monthDayOf(draft: EventDraft): MonthDay {
  if (!byMonth(draft) || draft.monthDay === 'date') return 'date';
  const positions = monthPositions(draft);
  return positions[draft.monthDay] ? draft.monthDay : positions.nth ? 'nth' : 'date';
}

/** Months that lose their last day in some years. Every lunar month can have 29 or 30 days. */
const LEAP_DAYS: Record<CalendarKind, (month: number, day: number) => boolean> = {
  gregorian: (month, day) => month === 2 && day === 29,
  'solar-hijri': (month, day) => month === 12 && day === 30,
  'lunar-hijri': (_, day) => day === 30,
};

/** Whether a month or year can lack the chosen day, so that the policy matters. */
export function canLackDay(draft: EventDraft): boolean {
  if (!byMonth(draft) || monthDayOf(draft) !== 'date') return false;
  const { calendar, start, frequency } = draft;
  const day = parseInteger(start.day) ?? 0;
  if (frequency === 'yearly') return LEAP_DAYS[calendar](start.month, day);
  // Every month comes: only February has less than 29 days.
  return day <= 31 && day > (calendar === 'gregorian' ? 28 : 29);
}

/** The weekday on which the event starts always belongs to a weekly series. */
export function startWeekday({ start, calendar }: EventDraft): Weekday | undefined {
  const day = tryReadDate(start, calendar);
  return day === undefined ? undefined : engine.weekday(day);
}

const RULE_FIELDS = [
  'calendar',
  'start',
  'frequency',
  'interval',
  'missingDay',
  'monthDay',
  'otherWeekdays',
] as const;

/** The parts of the form that decide on which days a series falls. */
const ruleOf = (draft: EventDraft): string =>
  JSON.stringify(
    RULE_FIELDS.map((field) =>
      // The order in which the weekdays were ticked does not matter.
      field === 'otherWeekdays' ? [...draft.otherWeekdays].sort() : draft[field],
    ),
  );

export interface BuildOptions {
  readonly id: string;
  readonly now: string;
  /** The event being edited, with the draft that was made from it. */
  readonly original?: { readonly event: PersonalEvent; readonly draft: EventDraft };
}

/** A typed time such as "9:05", "0905" or "۹:۰۵" as HH:MM; empty if it is none. */
export function readClock(text: string): string {
  const [, hours = '', minutes = ''] = /^(.{1,2}?)[:.٫]?(.{2})$/.exec(text.trim()) ?? [];
  const [h, m] = [parseInteger(hours), parseInteger(minutes)];
  if (h === undefined || m === undefined || h > 23 || m > 59) return '';
  return minutesToClock(h * 60 + m);
}

/** NaN for an empty field, which the check of the event rejects. */
function clockToMinutes(time: string): number {
  const [hours = NaN, minutes = NaN] = time.split(':').map(Number);
  return time === '' ? NaN : hours * 60 + minutes;
}

/** Turns the form into an event, or names the first problem. */
export function buildEvent(
  draft: EventDraft,
  { id, now, original }: BuildOptions,
): Checked<PersonalEvent> {
  const { calendar } = draft;
  const start = tryReadDate(draft.start, calendar);
  const end = tryReadDate(draft.end, calendar);
  if (start === undefined || end === undefined) return { problem: 'date' };

  const sameRule =
    original?.event.recurrence !== undefined && ruleOf(draft) === ruleOf(original.draft);

  let recurrence: unknown;
  if (draft.frequency !== 'never') {
    const { year, month, day } = engine.fromDayNumber(start, calendar);
    const until = tryReadDate(draft.until, calendar);
    if (draft.endKind === 'until' && until === undefined) return { problem: 'until' };
    const monthDay = monthDayOf(draft);
    recurrence = {
      frequency: draft.frequency,
      interval: parseInteger(draft.interval),
      calendar,
      missingDay: draft.missingDay,
      ...(monthDay === 'date' ? {} : { position: monthPositions(draft)[monthDay] }),
      ...(draft.frequency === 'weekly' && draft.otherWeekdays.length > 0
        ? {
            week: {
              days: [...new Set([engine.weekday(start), ...draft.otherWeekdays])],
              start: draft.weekStart,
            },
          }
        : {}),
      // An unchanged rule keeps its anchor and removed steps; otherwise the steps are numbered anew.
      anchor: sameRule ? original!.event.recurrence!.anchor : { year, month, day },
      removed: sameRule ? original!.event.recurrence!.removed : [],
      ...(draft.endKind === 'count' ? { end: { count: parseInteger(draft.count) } } : {}),
      ...(draft.endKind === 'until' ? { end: { until: dayToIso(engine, until!) } } : {}),
    };
  }

  return checkEvent(engine, {
    id,
    title: draft.title,
    location: draft.location.trim(),
    description: draft.description.trim(),
    categoryId: draft.categoryId,
    startDate: dayToIso(engine, start),
    endDate: dayToIso(engine, end),
    ...(draft.allDay
      ? {}
      : { time: { start: draft.startTime, end: draft.endTime, zone: draft.zone } }),
    recurrence,
    reminders: draft.reminders.map(({ minutes, days, time }) =>
      draft.allDay ? days * DAY_MINUTES - clockToMinutes(time) : minutes,
    ),
    createdAt: original?.event.createdAt ?? now,
    updatedAt: now,
  });
}
