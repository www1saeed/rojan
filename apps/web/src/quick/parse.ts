import {
  CALENDAR_KINDS,
  type CalendarKind,
  type DayNumber,
  type Weekday,
} from '@rojan/calendar-core';
import {
  DAY_MINUTES,
  dayOfPosition,
  minutesToClock,
  type Frequency,
  type MonthPosition,
} from '@rojan/event-engine';
import { createLocalizer, LOCALES } from '@rojan/localization';
import { engine } from '../calendar';
import { shifted } from '../dates/model';
import type { MonthDay } from '../event-draft';
import { fold } from '../search';
import * as W from './words';

export interface QuickEntry {
  /** What is left when all times are taken out. */
  readonly title: string;
  /** Missing if the text names no day. */
  readonly day?: DayNumber;
  /** The text names only a time, and the day is the next one with it. */
  readonly assumed?: true;
  /** For something that takes several days. */
  readonly lastDay?: DayNumber;
  readonly time?: {
    readonly start: string;
    readonly end: string;
    /** Whether the end is on the next day. */
    readonly overnight: boolean;
  };
  readonly frequency?: Frequency;
  readonly monthDay?: MonthDay;
  /** All days of a series with several days a week. */
  readonly weekdays?: readonly Weekday[];
  /** The calendar of a named month; otherwise the main one. */
  readonly calendar: CalendarKind;
}

export interface QuickOptions {
  readonly today: DayNumber;
  /** Minutes since midnight. */
  readonly minute: number;
  readonly calendar: CalendarKind;
  readonly weekStart: Weekday;
}

interface Token {
  readonly text: string;
  readonly word: string;
}
/** A recognized part, and the position after it. */
type Found<T> = { readonly value: T; readonly end: number } | undefined;

const LONGEST = 5;
const compact = (text: string): string => fold(text).replace(/[\u200c\s]/g, '');

function tokensOf(text: string): Token[] {
  // A dash between times is a word of its own; the ones in dates and names stay.
  const spaced = text
    .replace(
      /([\d۰-۹٠-٩])\s*[-–]\s*(?=[\d۰-۹٠-٩]{1,2}(?:[:.٫]\S+)?(?:\s|$|[ap]m))/giu,
      (all, digit: string, at: number) =>
        /[-/.][\d۰-۹٠-٩]*$/.test(text.slice(0, at)) ? all : `${digit} – `,
    )
    .replace(/([\d۰-۹٠-٩])(am|pm|uhr)\b/giu, '$1 $2');
  return spaced
    .split(/[\s,،]+/)
    .filter(Boolean)
    .map((part) => ({ text: part, word: compact(part) }));
}

/** Finds a word of a list, whether it is written with spaces, joined, or in one piece. */
function lookUp<T>(tokens: readonly Token[], at: number, list: ReadonlyMap<string, T>): Found<T> {
  let joined = '';
  let found: Found<T>;
  for (let end = at; end < Math.min(at + LONGEST, tokens.length); end += 1) {
    joined += tokens[end]!.word;
    const value = list.get(joined);
    if (value !== undefined) found = { value, end: end + 1 };
  }
  return found;
}

const integer = (word: string | undefined): number | undefined =>
  word !== undefined && /^\d+$/.test(word) ? Number(word) : undefined;
const numberAt = (tokens: readonly Token[], at: number): number | undefined =>
  integer(tokens[at]?.word) ?? W.NUMBERS.get(tokens[at]?.word ?? '');

const MONTHS: ReadonlyMap<string, { calendar: CalendarKind; month: number }> = new Map(
  LOCALES.flatMap((locale) => {
    const l10n = createLocalizer(locale, 'latin');
    return CALENDAR_KINDS.flatMap((calendar) =>
      l10n
        .monthNames(calendar)
        .map((name, index) => [compact(name), { calendar, month: index + 1 }] as const),
    );
  }),
);

function tryDay(calendar: CalendarKind, year: number, month: number, day: number) {
  try {
    return engine.toDayNumber({ calendar, year, month, day });
  } catch {
    return undefined;
  }
}

/** Without a year, the next such day is meant. A leap day can be some years away. */
function nextDate(calendar: CalendarKind, month: number, day: number, today: DayNumber) {
  const { year } = engine.fromDayNumber(today, calendar);
  for (let next = year; next <= year + 8; next += 1) {
    const found = tryDay(calendar, next, month, day);
    if (found !== undefined && found >= today) return found;
  }
  return undefined;
}

const calendarOfYear = (year: number): CalendarKind =>
  year >= 1200 && year <= 1500 ? 'solar-hijri' : 'gregorian';

interface Day {
  readonly last?: DayNumber;
  /** Minutes since midnight, for "in 30 minutes". */
  readonly minute?: number;
  readonly day: DayNumber;
  readonly calendar?: CalendarKind;
}

function numericDate(word: string, { today, calendar: main }: QuickOptions): Day | undefined {
  const yearFirst = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(word);
  if (yearFirst) {
    const [year, month, day] = yearFirst.slice(1).map(Number) as [number, number, number];
    const calendar = calendarOfYear(year);
    const found = tryDay(calendar, year, month, day);
    return found === undefined ? undefined : { day: found, calendar };
  }
  const dayFirst = /^(\d{1,2})([./])(\d{1,2})(?:\2(\d{4})?)?$/.exec(word);
  if (!dayFirst) return undefined;
  const [, first, mark, second, last] = dayFirst;
  let [day, month] = [Number(first), Number(second)];
  if (mark === '/') {
    // 3/4 is another day in every country, so it is not guessed.
    if (day <= 12 && month <= 12 && day !== month) return undefined;
    if (month > 12) [day, month] = [month, day];
  } else if (!last && !word.endsWith('.')) return undefined;
  const calendar = last ? calendarOfYear(Number(last)) : mark === '/' ? main : 'gregorian';
  const found = last
    ? tryDay(calendar, Number(last), month, day)
    : nextDate(calendar, month, day, today);
  return found === undefined ? undefined : { day: found, calendar };
}

/** The number of a day, such as "3.", "3rd" or "سوم". */
function dayOf(token: Token | undefined): number | undefined {
  const word = token?.word.replace(/^(\d+)(?:\.|st|nd|rd|th|م)$/, '$1');
  const day = integer(word) ?? (word === 'اول' ? 1 : undefined);
  return day !== undefined && day >= 1 && day <= 31 ? day : undefined;
}

function dateAt(tokens: readonly Token[], at: number, options: QuickOptions): Found<Day> {
  const { today } = options;
  if (at >= tokens.length) return undefined;
  const numeric = numericDate(tokens[at]!.word, options);
  if (numeric) return { value: numeric, end: at + 1 };

  let day = dayOf(tokens[at]);
  let month: Found<{ calendar: CalendarKind; month: number }>;
  let end: number;
  if (day !== undefined) {
    month = lookUp(tokens, lookUp(tokens, at + 1, W.OF)?.end ?? at + 1, MONTHS);
    if (!month) return undefined;
    end = lookUp(tokens, month.end, W.OF)?.end ?? month.end;
  } else {
    // "March 12"
    month = lookUp(tokens, at, MONTHS);
    day = month && dayOf(tokens[month.end]);
    if (!month || day === undefined) return undefined;
    end = month.end + 1;
  }
  const { calendar } = month.value;
  const year = integer(tokens[end]?.word);
  const withYear = year !== undefined && year >= 1000;
  const found = withYear
    ? tryDay(calendar, year, month.value.month, day)
    : nextDate(calendar, month.value.month, day, today);
  if (found === undefined) return undefined;
  return { value: { day: found, calendar }, end: withYear ? end + 1 : end };
}

function weekdayAt(tokens: readonly Token[], at: number, options: QuickOptions): Found<Day> {
  const { today, weekStart } = options;
  const start = lookUp(tokens, at, W.NEXT)?.end ?? at;
  const inWeek = (weekday: number) => (weekday - weekStart + 7) % 7;
  const nextWeek = today - inWeek(engine.weekday(today)) + 7;
  const week = lookUp(tokens, at, W.NEXT_WEEK);
  const weekday = lookUp(tokens, week?.end ?? start, W.WEEKDAYS);
  if (!weekday) return week && { value: { day: today + 7 }, end: week.end };
  const following = lookUp(tokens, weekday.end, W.NEXT_WEEK);
  if (week || following) {
    return {
      value: { day: nextWeek + inWeek(weekday.value) },
      end: following?.end ?? weekday.end,
    };
  }
  const ahead = (weekday.value - engine.weekday(today) + 7) % 7 || 7;
  return {
    value: { day: today + ahead },
    end: lookUp(tokens, weekday.end, W.NEXT_AFTER)?.end ?? weekday.end,
  };
}

/** "3 to 9 March", "from March 3 to April 2" or "Monday to Wednesday". */
function rangeAt(tokens: readonly Token[], at: number, options: QuickOptions): Found<Day> {
  const from = lookUp(tokens, at, W.FROM)?.end ?? at;
  const named = (index: number) =>
    dateAt(tokens, index, options) ?? weekdayAt(tokens, index, options);
  const first = named(from);
  const number = dayOf(tokens[from]);
  const until = lookUp(tokens, first?.end ?? from + 1, W.UNTIL);
  const last = until && named(until.end);
  if (!last) return undefined;
  const { calendar = options.calendar } = last.value;
  let day = first?.value.day;
  if (day === undefined && number !== undefined && last.value.calendar) {
    const end = engine.fromDayNumber(last.value.day, calendar);
    day = tryDay(calendar, end.year, end.month, number);
  }
  if (day === undefined) return undefined;
  // "Friday to Sunday", or "28 December to 3 January": the end is the next such day.
  let end = last.value.day;
  if (end < day && !last.value.calendar) end += 7;
  return end > day ? { value: { day, last: end, calendar }, end: last.end } : undefined;
}

/** "in 3 weeks", or "3 weeks" and a word that says "from now". */
function distanceAt(tokens: readonly Token[], at: number, options: QuickOptions): Found<Day> {
  const { today, calendar, minute } = options;
  const before = lookUp(tokens, at, W.IN);
  const from = before?.end ?? at;
  const article = /^(a|an|einem|einer)$/.test(tokens[from]?.word ?? '');
  const amount = article ? 1 : numberAt(tokens, from);
  const span = amount === undefined ? undefined : lookUp(tokens, from + 1, W.SPANS);
  if (amount === undefined || !span) return undefined;
  const after = lookUp(tokens, span.end, W.LATER);
  const unit = span.value;
  if (!before && !after) return undefined;
  const end = after?.end ?? span.end;
  if (unit === 'minutes' || unit === 'hours') {
    const then = minute + amount * (unit === 'hours' ? 60 : 1);
    const day = today + Math.floor(then / DAY_MINUTES);
    return { value: { day, minute: then % DAY_MINUTES }, end };
  }
  const day = shifted(today, amount, unit, calendar);
  return day === undefined ? undefined : { value: { day }, end };
}

interface Clock {
  readonly minute: number;
  /** Whether it was written so that only one half of the day can be meant. */
  readonly exact: boolean;
}

function clockAt(tokens: readonly Token[], at: number): Found<Clock & { marked: boolean }> {
  const word = tokens[at]?.word ?? '';
  const exact = /^(\d{1,2}):(\d{2})$/.exec(word);
  const dotted = /^(\d{1,2})[.٫](\d{2})$/.exec(word);
  const uhr = (index: number) => lookUp(tokens, index, W.CLOCK);
  if (exact || (dotted && uhr(at + 1))) {
    const [hour, minute] = (exact ?? dotted)!.slice(1).map(Number) as [number, number];
    if (hour > 23 || minute > 59) return undefined;
    const value = { minute: hour * 60 + minute, exact: word.startsWith('0') || !!dotted };
    return { value: { ...value, marked: true }, end: uhr(at + 1)?.end ?? at + 1 };
  }
  const halfTo = lookUp(tokens, at, W.HALF_TO);
  const next = halfTo && numberAt(tokens, halfTo.end);
  if (next !== undefined && next >= 1 && next <= 24) {
    const end = uhr(halfTo!.end + 1)?.end ?? halfTo!.end + 1;
    return { value: { minute: next * 60 - 30, exact: false, marked: true }, end };
  }
  const hour = numberAt(tokens, at);
  if (hour === undefined || hour > 24) return undefined;
  const clock = uhr(at + 1);
  if (clock) {
    const minute = integer(tokens[clock.end]?.word);
    const more = minute !== undefined && minute > 0 && minute < 60 ? minute : 0;
    return {
      value: { minute: (hour % 24) * 60 + more, exact: true, marked: true },
      end: more ? clock.end + 1 : clock.end,
    };
  }
  const half = lookUp(tokens, at + 1, W.HALF);
  const minute = (hour % 24) * 60 + (half?.value ?? 0);
  return { value: { minute, exact: false, marked: false }, end: half?.end ?? at + 1 };
}

const inPart = (minute: number, part: W.Part | undefined): number => {
  const hour = Math.floor(minute / 60);
  if (part === 'morning') return hour === 12 ? minute - 720 : minute;
  if (part === 'evening') return hour < 12 ? minute + 720 : minute;
  if (part === 'noon') return hour < 4 ? minute + 720 : minute;
  return minute;
};

interface Time {
  readonly start: number;
  readonly end?: number;
}

function timeAt(
  tokens: readonly Token[],
  at: number,
  { part: known, day }: { part?: W.Part | undefined; day?: Day | undefined } = {},
): Found<Time> {
  const from = lookUp(tokens, at, W.FROM);
  let lead = from ?? lookUp(tokens, at, W.AT);
  if (from) lead = lookUp(tokens, from.end, W.AT) ?? from;
  const partBefore = lookUp(tokens, lead?.end ?? at, W.DAY_PARTS);
  const inner = partBefore && (lookUp(tokens, partBefore.end, W.AT) ?? partBefore);
  const begin = inner?.end ?? lead?.end ?? at;
  const first = clockAt(tokens, begin);
  if (!first) {
    // "noon" is a time of its own.
    const noon = partBefore?.value === 'noon' && partBefore;
    return noon ? { value: { start: 720 }, end: noon.end } : undefined;
  }
  let { end } = first;
  const partFirst = lookUp(tokens, end, W.DAY_PARTS);
  if (partFirst) end = partFirst.end;
  const until = lookUp(tokens, end, W.UNTIL);
  const second = until && clockAt(tokens, lookUp(tokens, until.end, W.AT)?.end ?? until.end);
  const partLast = second && lookUp(tokens, second.end, W.DAY_PARTS);
  // A bare number is only a time if something says so, as in "Monday 9–17".
  const range = day && second && lookUp(tokens, end, W.DASH);
  const marked =
    range ??
    lead ??
    partBefore ??
    partFirst ??
    partLast ??
    (first.value.marked || second?.value.marked);
  if (!marked || (from && !second && !first.value.marked && !partFirst)) return undefined;

  const part = partFirst?.value ?? partBefore?.value ?? partLast?.value ?? known;
  const resolve = ({ minute, exact }: Clock, part: W.Part | undefined): number => {
    if (part) return inPart(minute, part);
    // Hardly anybody means five in the morning with "at 5".
    return !exact && minute >= 60 && minute < 420 ? minute + 720 : minute;
  };
  // With an hour after 12, the other time counts up to 24 as well.
  const exact =
    first.value.exact ||
    first.value.minute >= 780 ||
    (second !== undefined && (second.value.exact || second.value.minute >= 780));
  const start = resolve({ minute: first.value.minute, exact }, part);
  if (!second) return { value: { start }, end };
  let last = resolve({ minute: second.value.minute, exact }, partLast?.value ?? part);
  // "10 to 2" ends in the afternoon.
  if (last <= start && !exact && last + 720 > start && last < 720) last += 720;
  return { value: { start, end: last }, end: partLast?.end ?? second.end };
}

function lengthAt(tokens: readonly Token[], at: number): Found<number> {
  const before = lookUp(tokens, at, W.FOR);
  const from = before?.end ?? at;
  const amount = numberAt(tokens, from);
  const span = amount === undefined ? undefined : lookUp(tokens, from + 1, W.SPANS);
  if (amount === undefined || !span) return undefined;
  const long = tokens[span.end]?.word === 'lang';
  const size = { minutes: 1, hours: 60 }[span.value as 'minutes' | 'hours'];
  if (!size || amount === 0 || amount * size >= DAY_MINUTES || (!before && !long)) return undefined;
  return { value: amount * size, end: long ? span.end + 1 : span.end };
}

interface Repeat {
  readonly position?: MonthPosition;
  /** "The 5th of every month". */
  readonly dayOfMonth?: number;
  readonly frequency: Frequency;
  readonly weekdays?: readonly Weekday[];
}
function repeatAt(tokens: readonly Token[], at: number): Found<Repeat> {
  const adverb = lookUp(tokens, at, W.ADVERBS);
  if (adverb) return { value: { frequency: adverb.value }, end: adverb.end };
  const workdays = lookUp(tokens, at, W.WORKDAYS);
  if (workdays) {
    return { value: { frequency: 'weekly', weekdays: workdays.value }, end: workdays.end };
  }
  const every = lookUp(tokens, at, W.EVERY);
  // "every first Monday", "the first Monday of every month", "every month on the first Monday"
  const month = lookUp(tokens, at, W.EVERY_MONTH);
  const before = month ?? every;
  const from = before?.end ?? at;
  const ordinal =
    lookUp(tokens, from, W.ORDINALS) ??
    lookUp(tokens, lookUp(tokens, from, W.ON)?.end ?? from, W.ORDINALS);
  const named = ordinal && lookUp(tokens, ordinal.end, W.WEEKDAYS);
  if (named) {
    const after = lookUp(tokens, named.end, W.EVERY_MONTH);
    if (before ?? after) {
      const end = (after ?? lookUp(tokens, named.end, W.OF_MONTH) ?? named).end;
      const position = { nth: ordinal.value, weekday: named.value };
      return { value: { frequency: 'monthly', position }, end };
    }
  }
  const monthly = dayOfMonthAt(tokens, at);
  if (monthly) return monthly;
  if (!every) return undefined;
  const weekdays: Weekday[] = [];
  let { end } = every;
  for (;;) {
    // "Monday, Wednesday and every Friday"
    const and = weekdays.length > 0 ? (lookUp(tokens, end, W.AND)?.end ?? end) : end;
    const from = weekdays.length > 0 ? (lookUp(tokens, and, W.EVERY)?.end ?? and) : and;
    const weekday = lookUp(tokens, from, W.WEEKDAYS);
    if (!weekday) break;
    weekdays.push(weekday.value);
    ({ end } = weekday);
  }
  if (weekdays.length > 0) return { value: { frequency: 'weekly', weekdays }, end };
  const period = lookUp(tokens, every.end, W.PERIODS);
  return period && { value: { frequency: period.value }, end: period.end };
}

/** "The 5th of every month", or "every month on the 5th". */
function dayOfMonthAt(tokens: readonly Token[], at: number): Found<Repeat> {
  const month = lookUp(tokens, at, W.EVERY_MONTH);
  const on = lookUp(tokens, month?.end ?? at, W.ON);
  const from = on?.end ?? month?.end ?? at;
  const dayOfMonth = dayOf(tokens[from]);
  if (dayOfMonth === undefined) return undefined;
  const value = { frequency: 'monthly', dayOfMonth } as const;
  // A bare number after the month can be a time: "every month 5 pm".
  if (month)
    return on && !clockAt(tokens, from)?.value.marked ? { value, end: from + 1 } : undefined;
  // "Pay 20 every month" is an amount. At the start of the sentence, it is the day.
  if (!on && at > 0 && integer(tokens[from]!.word) !== undefined) return undefined;
  const after = lookUp(tokens, from + 1, W.EVERY_MONTH);
  return after && { value, end: after.end };
}

/** Reads a sentence such as "Friday 2 pm team meeting". Nothing leaves the device. */
export function parseQuick(text: string, options: QuickOptions): QuickEntry {
  const { today, minute, calendar } = options;
  const tokens = tokensOf(text);
  const rest: Token[] = [];
  let day: Day | undefined;
  let repeat: Repeat | undefined;
  let time: Time | undefined;
  let length: number | undefined;
  let part: W.Part | undefined;
  let at = 0;
  while (at < tokens.length) {
    const take = <T>(found: Found<T>, store: (value: T) => void): boolean => {
      if (!found) return false;
      store(found.value);
      at = found.end;
      return true;
    };
    if (!repeat && take(repeatAt(tokens, at), (value) => (repeat = value))) continue;
    if (!length && take(lengthAt(tokens, at), (value) => (length = value))) continue;
    if (!day) {
      const evening = () => {
        day = { day: today };
        part = 'evening';
      };
      if (take(lookUp(tokens, at, W.TONIGHT), evening)) continue;
      const lead = lookUp(tokens, at, W.ON)?.end;
      const found = [at, ...(lead === undefined ? [] : [lead])]
        .map((from) =>
          from < tokens.length
            ? (rangeAt(tokens, from, options) ??
              dateAt(tokens, from, options) ??
              distanceAt(tokens, from, options) ??
              weekdayAt(tokens, from, options) ??
              relativeAt(tokens, from, today))
            : undefined,
        )
        .find(Boolean);
      if (take(found, (value) => (day = value))) {
        // "tomorrow evening at 8"
        const named = lookUp(tokens, at, W.DAY_PARTS);
        if (named && !timeAt(tokens, at)) take(named, (value) => (part = value));
        else if (tokens[at]?.word === 'morgen') {
          part = 'morning';
          at += 1;
        }
        continue;
      }
    }
    if (!time && take(timeAt(tokens, at, { part, day }), (value) => (time = value))) continue;
    rest.push(tokens[at]!);
    at += 1;
  }

  const { frequency, weekdays, position, dayOfMonth } = repeat ?? {};
  if (day?.minute !== undefined) time ??= { start: day.minute };
  let first = day?.day;
  if (position) {
    // The position decides about the day, from the named one on.
    const from = first ?? (time && time.start <= minute ? today + 1 : today);
    first = nextPosition(day?.calendar ?? calendar, position, from);
  }
  if (dayOfMonth !== undefined) {
    const from = first ?? (time && time.start <= minute ? today + 1 : today);
    first = nextDayOfMonth(day?.calendar ?? calendar, dayOfMonth, from);
  }
  if (first === undefined && weekdays) {
    first = time && time.start <= minute ? today + 1 : today;
    while (!weekdays.includes(engine.weekday(first))) first += 1;
  }
  const assumed = first === undefined && time !== undefined && !frequency;
  if (first === undefined && (time || frequency)) {
    // The next time at which the clock shows this.
    first = time && time.start <= minute ? today + 1 : today;
  }
  const last = time && (time.end ?? time.start + (length ?? 60));
  return {
    title: rest.map(({ text }) => text).join(' '),
    ...(first === undefined ? {} : { day: Math.min(first, engine.range.last) }),
    ...(assumed ? { assumed } : {}),
    ...(time && last !== undefined
      ? {
          time: {
            start: minutesToClock(time.start),
            end: minutesToClock(last % DAY_MINUTES),
            overnight: last >= DAY_MINUTES || last < time.start,
          },
        }
      : {}),
    ...(day?.last === undefined ? {} : { lastDay: day.last }),
    ...(frequency ? { frequency } : {}),
    ...(position ? { monthDay: position.nth === -1 ? 'last' : 'nth' } : {}),
    ...(weekdays && weekdays.length > 1 ? { weekdays } : {}),
    calendar: day?.calendar ?? calendar,
  };
}

function nextPosition(calendar: CalendarKind, position: MonthPosition, from: DayNumber) {
  const { year, month } = engine.fromDayNumber(from, calendar);
  for (let index = month - 1; index < month + 1; index += 1) {
    const inYear = year + Math.floor(index / 12);
    if (inYear > engine.yearRange(calendar).last) break;
    const day = dayOfPosition(engine, calendar, inYear, (index % 12) + 1, position);
    if (day !== undefined && day >= from) return day;
  }
  return undefined;
}

function nextDayOfMonth(calendar: CalendarKind, day: number, from: DayNumber) {
  const { year, month } = engine.fromDayNumber(from, calendar);
  // Not every month has a 31st.
  for (let index = month - 1; index < month + 11; index += 1) {
    const found = tryDay(calendar, year + Math.floor(index / 12), (index % 12) + 1, day);
    if (found !== undefined && found >= from) return found;
  }
  return undefined;
}

function relativeAt(tokens: readonly Token[], at: number, today: DayNumber): Found<Day> {
  const found = lookUp(tokens, at, W.RELATIVE_DAYS);
  return found && { value: { day: today + found.value }, end: found.end };
}
