import type { CalendarEngine, DayNumber } from '@rojan/calendar-core';
import {
  isoToDay,
  occurrencesBetween,
  startOfStep,
  toInstant,
  type Category,
  type PersonalData,
  type PersonalEvent,
} from '@rojan/event-engine';
import { escapeText, foldLine, formatDay, formatLocal, formatUtc } from './format';
import { timeZoneLines } from './time-zone';

export const EXPANDED_YEARS = 5;
const ZONE_YEARS = 10;
export const YEAR = 366;
/** UIDs of occurrences written one by one: prefix, ID of the series, step. */
export const OCCURRENCE_UID = /^rojan-occurrence:(.+):(\d+)$/;

const WEEKDAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'] as const;

/** The rule in the words of the format, or undefined if there is none that others understand. */
export function ruleOf(engine: CalendarEngine, event: PersonalEvent): string | undefined {
  const { frequency, interval, calendar, anchor, missingDay, week, position, end } =
    event.recurrence!;
  const parts = [`FREQ=${frequency.toUpperCase()}`];
  if (interval > 1) parts.push(`INTERVAL=${interval}`);
  if (week) {
    parts.push(`BYDAY=${week.days.map((day) => WEEKDAYS[day]).join(',')}`);
    parts.push(`WKST=${WEEKDAYS[week.start]}`);
  }
  if (frequency === 'monthly' || frequency === 'yearly') {
    if (calendar !== 'gregorian') return undefined;
    if (frequency === 'yearly') parts.push(`BYMONTH=${anchor.month}`);
    const always = frequency === 'yearly' && anchor.month !== 2;
    if (position) {
      parts.push(`BYDAY=${position.nth}${WEEKDAYS[position.weekday]}`);
    } else if (anchor.day <= 28 || always || missingDay === 'skip') {
      // Dates that do not exist are left out by default.
      parts.push(`BYMONTHDAY=${anchor.day}`);
    } else if (missingDay === 'last-valid-day' && (frequency === 'yearly' || anchor.day === 31)) {
      parts.push('BYMONTHDAY=-1');
    } else {
      // "The 30th or the last day" needs BYSETPOS, which common readers get wrong in this case.
      return undefined;
    }
  }
  if (end && 'count' in end) parts.push(`COUNT=${end.count}`);
  if (end && 'until' in end) {
    const until = isoToDay(engine, end.until);
    const { time } = event;
    parts.push(
      `UNTIL=${time ? formatUtc(toInstant(until, time.start, time.zone)) : formatDay(until)}`,
    );
  }
  return parts.join(';');
}

export interface CalendarFile {
  readonly text: string;
  /** Number of events in the file. Zero if nothing is left of the series that are written one by one. */
  readonly written: number;
  /** Series without a rule that other calendars understand; they are written as single events for some years. */
  readonly expanded: number;
}

export interface WriteOptions {
  readonly now: number;
  readonly today: DayNumber;
  readonly productId: string;
}

/** The zone of a time. Names such as "+03:30" need quotes, or the colon would end the parameter. */
const zoneParameter = (zone: string): string => `TZID=${/[:;,]/.test(zone) ? `"${zone}"` : zone}`;

/** Writes events as an iCalendar file (RFC 5545). */
export function writeCalendar(
  engine: CalendarEngine,
  { events, categories }: PersonalData,
  { now, today, productId }: WriteOptions,
): CalendarFile {
  const lines: string[] = [];
  const zones = new Map<string, { first: DayNumber; last: DayNumber }>();
  const names = new Map(categories.map(({ id, name }: Category) => [id, name]));
  let expanded = 0;
  let written = 0;

  const writeEvent = (event: PersonalEvent, uid: string, day: DayNumber, more: string[] = []) => {
    written += 1;
    const { time } = event;
    const length = isoToDay(engine, event.endDate) - isoToDay(engine, event.startDate);
    const property = (name: string, on: DayNumber, clock: string): string => {
      if (!time) return `${name};VALUE=DATE:${formatDay(on)}`;
      if (time.zone === 'UTC') return `${name}:${formatLocal(on, clock)}Z`;
      const known = zones.get(time.zone) ?? { first: on, last: on };
      zones.set(time.zone, { first: Math.min(known.first, on), last: Math.max(known.last, on) });
      return `${name};${zoneParameter(time.zone)}:${formatLocal(on, clock)}`;
    };
    lines.push(
      'BEGIN:VEVENT',
      `UID:${escapeText(uid)}`,
      `DTSTAMP:${formatUtc(now)}`,
      `CREATED:${formatUtc(Date.parse(event.createdAt))}`,
      `LAST-MODIFIED:${formatUtc(Date.parse(event.updatedAt))}`,
      `SUMMARY:${escapeText(event.title)}`,
      property('DTSTART', day, time?.start ?? ''),
    );
    // The end of an all-day event is the day after. A timed event of no length has no end.
    if (!time) lines.push(property('DTEND', day + length + 1, ''));
    else if (length > 0 || time.end !== time.start) {
      lines.push(property('DTEND', day + length, time.end));
    }
    lines.push(...more);
    if (event.location) lines.push(`LOCATION:${escapeText(event.location)}`);
    if (event.description) lines.push(`DESCRIPTION:${escapeText(event.description)}`);
    const category = event.categoryId && names.get(event.categoryId);
    if (category) lines.push(`CATEGORIES:${escapeText(category)}`);
    for (const minutes of event.reminders ?? []) {
      lines.push(
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:${escapeText(event.title)}`,
        `TRIGGER:${minutes > 0 ? '-' : ''}PT${Math.abs(minutes)}M`,
        'END:VALARM',
      );
    }
    lines.push('END:VEVENT');
  };

  for (const event of events) {
    const { recurrence, time } = event;
    if (!recurrence) {
      writeEvent(event, event.id, isoToDay(engine, event.startDate));
      continue;
    }
    const rule = ruleOf(engine, event);
    if (rule === undefined) {
      expanded += 1;
      const last = Math.min(today + EXPANDED_YEARS * YEAR, engine.range.last);
      const found = occurrencesBetween(engine, [event], today, last, time?.zone ?? 'UTC');
      for (const { step, eventDay } of found) {
        if (eventDay >= today) writeEvent(event, `rojan-occurrence:${event.id}:${step}`, eventDay);
      }
      continue;
    }
    const removed = recurrence.removed.flatMap((step) => {
      const day = startOfStep(engine, event, step);
      if (day === undefined) return [];
      if (!time) return [`EXDATE;VALUE=DATE:${formatDay(day)}`];
      const local = formatLocal(day, time.start);
      return [
        time.zone === 'UTC' ? `EXDATE:${local}Z` : `EXDATE;${zoneParameter(time.zone)}:${local}`,
      ];
    });
    writeEvent(event, event.id, isoToDay(engine, event.startDate), [`RRULE:${rule}`, ...removed]);
  }

  const horizon = today + ZONE_YEARS * YEAR;
  const zoneLines = [...zones].flatMap(([zone, { first, last }]) =>
    timeZoneLines(
      zone,
      toInstant(first, '00:00', zone),
      toInstant(Math.max(last, horizon), '00:00', zone),
    ),
  );
  const all = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:${escapeText(productId)}`,
    'CALSCALE:GREGORIAN',
    ...zoneLines,
    ...lines,
    'END:VCALENDAR',
  ];
  return { text: all.map((line) => `${foldLine(line)}\r\n`).join(''), written, expanded };
}
