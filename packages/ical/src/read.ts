import type { DayNumber } from '@rojan/calendar-core';
import {
  checkEvent,
  DAY_MINUTES,
  dayToIso,
  MAX_REMINDER_MINUTES,
  MAX_REMINDERS,
  minutesToClock,
  occurrencesBetween,
  type PersonalEvent,
} from '@rojan/event-engine';
import {
  inZone,
  readDuration,
  readMoment,
  Skipped,
  type Moment,
  type ReadContext,
  type SkipReason,
} from './moment';
import { parseCalendars, splitTexts, unescapeText, type Component, type Property } from './parse';
import { readRule } from './rule';

export const MAX_EVENTS = 10_000;
const MAX_TITLE = 300;
const MAX_TEXT = 20_000;

export type FileProblem = 'not-a-calendar' | 'too-large';

export interface ReadEvent {
  /** Without category; the file knows only its name. */
  readonly event: PersonalEvent;
  readonly category?: string;
  /** Names of the properties that Rojan cannot keep. */
  readonly lost: readonly string[];
  /** The file names no time zone for the event. */
  readonly floating: boolean;
}

export interface ReadCalendar {
  readonly events: readonly ReadEvent[];
  /** Events that are left out as a whole. */
  readonly skipped: readonly { readonly title: string; readonly reason: SkipReason }[];
  /** Number of tasks, journal entries and the like. */
  readonly others: number;
}

export interface ReadOptions extends ReadContext {
  readonly now: number;
  /** Title for events that have none. */
  readonly untitled: string;
}

const KEPT = new Set(
  (
    'SUMMARY DESCRIPTION LOCATION CATEGORIES DTSTART DTEND DURATION RRULE EXDATE UID ' +
    'RECURRENCE-ID CREATED LAST-MODIFIED DTSTAMP SEQUENCE'
  ).split(' '),
);
/** Values that say nothing an event in Rojan does not say as well. */
const TRIVIAL = new Set(['TRANSP:OPAQUE', 'CLASS:PUBLIC', 'STATUS:CONFIRMED', 'PRIORITY:0']);
/** Internal notes of other programs. */
const INTERNAL = /^X-(APPLE|EVOLUTION|LIC|MICROSOFT|MOZ|MS|WR)-/;

const find = ({ properties }: Component, name: string): Property | undefined =>
  properties.find((property) => property.name === name);
const all = ({ properties }: Component, name: string): Property[] =>
  properties.filter((property) => property.name === name);
const textOf = (component: Component, name: string): string =>
  unescapeText(find(component, name)?.value ?? '').trim();
const isCancelled = (component: Component): boolean =>
  find(component, 'STATUS')?.value.trim().toUpperCase() === 'CANCELLED';
const sequence = (component: Component): number =>
  Number.parseInt(find(component, 'SEQUENCE')?.value ?? '0', 10) || 0;

function readEnd(context: ReadContext, component: Component, start: Moment): Moment {
  const dtend = find(component, 'DTEND');
  if (dtend) {
    const end = readMoment(context, dtend, dtend.value);
    if ((end.time === undefined) !== (start.time === undefined)) throw new Skipped('date');
    // The end of an all-day event is the day after its last day. Some programs forget that.
    if (end.time === undefined) return { day: end.day === start.day ? end.day : end.day - 1 };
    return inZone(end, start.zone!);
  }
  const property = find(component, 'DURATION');
  if (!property) return start;
  const duration = readDuration(property.value);
  if (!duration || duration.sign < 0) throw new Skipped('date');
  const { days, minutes } = duration;
  if (start.time === undefined) {
    if (minutes > 0) throw new Skipped('date');
    return { day: start.day + Math.max(0, days - 1) };
  }
  const [h = 0, m = 0] = start.time.split(':').map(Number);
  const total = h * 60 + m + minutes;
  return {
    day: start.day + days + Math.floor(total / DAY_MINUTES),
    time: minutesToClock(total % DAY_MINUTES),
    zone: start.zone!,
  };
}

function readReminders(component: Component, allDay: boolean, lost: Set<string>): number[] {
  const reminders = new Set<number>();
  for (const alarm of component.children) {
    if (alarm.name !== 'VALARM') {
      lost.add(alarm.name);
      continue;
    }
    const action = find(alarm, 'ACTION')?.value.toUpperCase();
    if (action === 'NONE') continue;
    const trigger = find(alarm, 'TRIGGER');
    const duration =
      trigger && trigger.params.get('RELATED')?.toUpperCase() !== 'END'
        ? readDuration(trigger.value)
        : undefined;
    const minutes = duration
      ? -duration.sign * (duration.days * DAY_MINUTES + duration.minutes) || 0
      : Number.NaN;
    const earliest = allDay ? 1 - DAY_MINUTES : 0;
    const usable = minutes >= earliest && minutes <= MAX_REMINDER_MINUTES;
    if (action === 'EMAIL' || !usable) lost.add('VALARM');
    else if (reminders.size < MAX_REMINDERS || reminders.has(minutes)) reminders.add(minutes);
    else lost.add('VALARM');
  }
  return [...reminders];
}

function readTimestamp(context: ReadContext, component: Component, names: string[]): string | null {
  for (const name of names) {
    const property = find(component, name);
    if (!property) continue;
    try {
      const { day, time = '00:00' } = inZone(readMoment(context, property, property.value), 'UTC');
      return `${dayToIso(context.engine, day)}T${time}:${property.value.trim().slice(13, 15) || '00'}.000Z`;
    } catch {
      // Not needed to understand the event.
    }
  }
  return null;
}

function limited(value: string, max: number, name: string, lost: Set<string>): string {
  if (value.length <= max) return value;
  lost.add(name);
  return value.slice(0, max);
}

function readEvent(options: ReadOptions, component: Component, id: string): ReadEvent {
  const { engine, now, untitled, zone } = options;
  if (component.broken) throw new Skipped('invalid');
  const dtstart = find(component, 'DTSTART');
  if (!dtstart) throw new Skipped('date');
  let start = readMoment(options, dtstart, dtstart.value);
  let end = readEnd(options, component, start);

  const rules = all(component, 'RRULE');
  if (rules.length > 1 || find(component, 'EXRULE') || find(component, 'RDATE')) {
    throw new Skipped('recurrence');
  }
  if (rules.length === 0 && start.zone === 'UTC') {
    // Only a series depends on the zone; a single instant is easier to edit in the user's own.
    start = inZone(start, zone);
    end = inZone(end, zone);
  }
  if (end.day < start.day) throw new Skipped('date');

  const lost = new Set<string>();
  if (start.rounded) lost.add('DTSTART');
  if (end.rounded && find(component, 'DTEND')) lost.add('DTEND');
  for (const { name, value } of component.properties) {
    if (KEPT.has(name) || INTERNAL.test(name) || value.trim() === '') continue;
    if (!TRIVIAL.has(`${name}:${value.trim().toUpperCase()}`)) lost.add(name);
  }
  const categories = all(component, 'CATEGORIES').flatMap(({ value }) => splitTexts(value));
  if (categories.length > 1) lost.add('CATEGORIES');
  const category = categories[0]?.slice(0, MAX_TITLE);

  const created = new Date(now).toISOString();
  const updatedAt = readTimestamp(options, component, ['LAST-MODIFIED', 'DTSTAMP']) ?? created;
  const checked = checkEvent(engine, {
    id,
    title: limited(textOf(component, 'SUMMARY') || untitled, MAX_TITLE, 'SUMMARY', lost),
    description: limited(textOf(component, 'DESCRIPTION'), MAX_TEXT, 'DESCRIPTION', lost),
    location: limited(textOf(component, 'LOCATION'), MAX_TEXT, 'LOCATION', lost),
    startDate: dayToIso(engine, start.day),
    endDate: dayToIso(engine, end.day),
    ...(start.time ? { time: { start: start.time, end: end.time, zone: start.zone } } : {}),
    ...(rules[0] ? { recurrence: readRule(options, rules[0], start) } : {}),
    reminders: readReminders(component, start.time === undefined, lost),
    createdAt: readTimestamp(options, component, ['CREATED']) ?? updatedAt,
    updatedAt,
  });
  if ('problem' in checked) {
    const { problem } = checked;
    if (['interval', 'count', 'until', 'recurrence'].includes(problem)) {
      throw new Skipped('recurrence');
    }
    throw new Skipped(problem === 'end-before-start' || problem === 'date' ? 'date' : 'invalid');
  }
  return {
    event: checked.value,
    ...(category ? { category } : {}),
    lost: [...lost].sort(),
    floating: start.floating === true,
  };
}

/** The step of a series that starts at the given moment. */
function stepAt(options: ReadOptions, event: PersonalEvent, moment: Moment): number | undefined {
  const { time, recurrence } = event;
  if (!recurrence) return undefined;
  const { day, time: at } = time ? inZone(moment, time.zone) : moment;
  // Some programs write only the day, even for events with a time.
  if (time && at !== undefined && at !== time.start) return undefined;
  const whole = { ...event, recurrence: { ...recurrence, removed: [] } };
  return occurrencesBetween(options.engine, [whole], day, day, time?.zone ?? 'UTC').find(
    ({ eventDay }: { eventDay: DayNumber }) => eventDay === day,
  )?.step;
}

/** A series or a single event, with the changes to single occurrences that belong to it. */
interface Group {
  main?: Component;
  readonly changes: Component[];
}

function readGroup(options: ReadOptions, uid: string, { main, changes }: Group): ReadEvent[] {
  const changeId = (change: Component): string =>
    `${uid}#${find(change, 'RECURRENCE-ID')!.value.trim()}`;
  const changed = changes
    .filter((change) => !isCancelled(change))
    .map((change) => readEvent(options, change, changeId(change)));
  if (!main) return changed;
  if (isCancelled(main)) throw new Skipped('cancelled');

  const read = readEvent(options, main, uid);
  const { recurrence } = read.event;
  if (!recurrence) return [read, ...changed];
  const lost = new Set(read.lost);
  const removed = new Set<number>();
  const context = { ...options, zone: read.event.time?.zone ?? options.zone };
  for (const property of all(main, 'EXDATE')) {
    for (const value of property.value.split(',')) {
      const step = stepAt(options, read.event, readMoment(context, property, value));
      if (step === undefined) lost.add('EXDATE');
      else removed.add(step);
    }
  }
  for (const change of changes) {
    const property = find(change, 'RECURRENCE-ID')!;
    if (property.params.has('RANGE')) throw new Skipped('recurrence');
    const step = stepAt(options, read.event, readMoment(context, property, property.value));
    if (step !== undefined) removed.add(step);
  }
  const steps = [...removed].sort((a, b) => a - b);
  const event = { ...read.event, recurrence: { ...recurrence, removed: steps } };
  return [{ ...read, event, lost: [...lost].sort() }, ...changed];
}

/** Reads an iCalendar file (RFC 5545). What Rojan cannot keep is reported, never guessed. */
export function readCalendar(
  text: string,
  options: ReadOptions,
): { readonly calendar: ReadCalendar } | { readonly problem: FileProblem } {
  const calendars = parseCalendars(text);
  // Version 1.0 is an older format with other rules.
  if (!calendars || calendars.some((c) => find(c, 'VERSION')?.value.trim() === '1.0')) {
    return { problem: 'not-a-calendar' };
  }
  const groups = new Map<string, Group>();
  let count = 0;
  let others = 0;
  for (const calendar of calendars) {
    for (const component of calendar.children) {
      if (component.name !== 'VEVENT') {
        if (component.name !== 'VTIMEZONE') others += 1;
        continue;
      }
      count += 1;
      const uid =
        textOf(component, 'UID') ||
        // The same file must give the same ID again.
        `rojan-import:${find(component, 'DTSTART')?.value}:${textOf(component, 'SUMMARY')}`;
      const group = groups.get(uid) ?? { changes: [] };
      groups.set(uid, group);
      if (find(component, 'RECURRENCE-ID')) group.changes.push(component);
      else if (!group.main || sequence(component) >= sequence(group.main)) group.main = component;
    }
  }
  if (count > MAX_EVENTS) return { problem: 'too-large' };

  const events: ReadEvent[] = [];
  const skipped: { title: string; reason: SkipReason }[] = [];
  for (const [uid, group] of groups) {
    try {
      events.push(...readGroup(options, uid, group));
    } catch (error) {
      if (!(error instanceof Skipped)) throw error;
      const component = group.main ?? group.changes[0]!;
      const title = textOf(component, 'SUMMARY').slice(0, MAX_TITLE) || options.untitled;
      skipped.push({ title, reason: error.reason });
    }
  }
  return { calendar: { events, skipped, others } };
}
