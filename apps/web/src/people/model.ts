import type { CalendarKind, CivilDate, DayNumber } from '@rojan/calendar-core';
import {
  firstDayOf,
  occurrencesBetween,
  type PersonalEvent,
  type PersonalOccurrence,
} from '@rojan/event-engine';
import { engine } from '../calendar';

/** Groups with a name in every language. All others are called what the user typed. */
export const KNOWN_GROUPS = ['family', 'relatives', 'friends', 'colleagues'] as const;
export type KnownGroup = (typeof KNOWN_GROUPS)[number];
export const isKnownGroup = (group: string): group is KnownGroup =>
  (KNOWN_GROUPS as readonly string[]).includes(group);

export interface Entry {
  readonly event: PersonalEvent;
  readonly group: string | undefined;
  /** The next time, today included. */
  readonly next: PersonalOccurrence | undefined;
}

/** Longer than a year of any calendar, with a day that moves to the next month. */
const YEAR = 400;

/** All birthdays and anniversaries, the next one first. */
export function entriesOf(events: readonly PersonalEvent[], today: DayNumber): Entry[] {
  const last = Math.min(today + YEAR, engine.range.last);
  return events
    .filter(({ person }) => person)
    .map((event) => ({
      event,
      group: event.person!.group,
      next: occurrencesBetween(engine, [event], today, last, 'UTC')[0],
    }))
    .sort((a, b) => (a.next?.firstDay ?? Infinity) - (b.next?.firstDay ?? Infinity));
}

/** The groups in use: the known ones first, then the others by name. */
export function groupsOf(events: readonly PersonalEvent[]): string[] {
  const used = new Set(events.flatMap(({ person }) => person?.group ?? []));
  const own = [...used].filter((group) => !isKnownGroup(group));
  return [
    ...KNOWN_GROUPS.filter((group) => used.has(group)),
    ...own.sort((a, b) => a.localeCompare(b)),
  ];
}

export interface Someone {
  readonly name: string;
  readonly birth: DayNumber;
}

/** Those who are born already and whose year of birth is known. */
export const peopleOf = (events: readonly PersonalEvent[], today: DayNumber): Someone[] =>
  events
    .filter(({ person }) => person?.kind === 'birthday' && person.yearKnown)
    .map((event) => ({ name: event.title, birth: firstDayOf(engine, event) }))
    .filter(({ birth }) => birth <= today)
    .sort((a, b) => a.birth - b.birth);

/** The birthday in a year; in a year without that day, the last day of the month. */
function birthdayIn({ month, day }: CivilDate, year: number, calendar: CalendarKind): DayNumber {
  const length = engine.monthLength(calendar, year, month);
  return engine.toDayNumber({ calendar, year, month, day: Math.min(day, length) });
}

/** Completed years in a calendar. */
export function ageOn(birth: DayNumber, day: DayNumber, calendar: CalendarKind): number {
  const from = engine.fromDayNumber(birth, calendar);
  const { year } = engine.fromDayNumber(day, calendar);
  return year - from.year - (day < birthdayIn(from, year, calendar) ? 1 : 0);
}

/** What happened in the years to which a total age can reach back, in Gregorian years. */
export const PAST = [1925, 1582, 1079, 622] as const;

export interface GroupNumbers {
  readonly people: readonly Someone[];
  readonly total: number;
  readonly average: number;
  readonly oldest: Someone;
  readonly youngest: Someone;
  /** Days between the oldest and the youngest. */
  readonly days: number;
  /** The Gregorian year that is as long ago as all are old together. Missing before the year 1. */
  readonly back?: { readonly year: number; readonly before?: (typeof PAST)[number] };
  /** The birthday on which all together complete a hundred, two hundred … years. */
  readonly round?: { readonly total: number; readonly day: DayNumber; readonly name: string };
  /** The next day on which somebody is exactly twice as old as somebody else. */
  readonly twice?: { readonly older: string; readonly younger: string; readonly day: DayNumber };
  /** Months with at least two birthdays that have more of them than all others. */
  readonly month?: { readonly month: number; readonly names: readonly string[] };
  /** Those who share the same day of the year. */
  readonly shared: readonly (readonly string[])[];
}

/** "Map.groupBy" is missing in many phones that are in use. */
function groupBy<T, K>(items: readonly T[], keyOf: (item: T) => K): Map<K, T[]> {
  const groups = new Map<K, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return groups;
}

/** Numbers about a group that nobody needs, but everybody likes. */
export function numbersOf(
  people: readonly Someone[],
  today: DayNumber,
  calendar: CalendarKind,
): GroupNumbers | undefined {
  const [oldest] = people;
  const youngest = people.at(-1);
  if (!oldest || !youngest) return undefined;
  const total = people.reduce((sum, { birth }) => sum + ageOn(birth, today, calendar), 0);
  const year = engine.fromDayNumber(today, 'gregorian').year - total;
  const before = PAST.filter((event) => year < event).at(-1);

  const byMonth = groupBy(people, ({ birth }) => engine.fromDayNumber(birth, calendar).month);
  const [first, second] = [...byMonth].sort((a, b) => b[1].length - a[1].length);
  const byDay = groupBy(people, ({ birth }) => {
    const { month, day } = engine.fromDayNumber(birth, calendar);
    return `${month}-${day}`;
  });
  const names = (found: readonly Someone[]) => found.map(({ name }) => name);
  const round = people.length > 1 ? roundTotal(people, total, today, calendar) : undefined;
  const twice = nextTwice(people, today);
  return {
    people,
    total,
    average: total / people.length,
    oldest,
    youngest,
    days: youngest.birth - oldest.birth,
    ...(year > 0 && people.length > 1 ? { back: { year, ...(before ? { before } : {}) } } : {}),
    ...(round ? { round } : {}),
    ...(twice ? { twice } : {}),
    ...(first && first[1].length > 1 && first[1].length > (second?.[1].length ?? 0)
      ? { month: { month: first[0], names: names(first[1]) } }
      : {}),
    shared: [...byDay.values()].filter((found) => found.length > 1).map(names),
  };
}

function roundTotal(
  people: readonly Someone[],
  total: number,
  today: DayNumber,
  calendar: CalendarKind,
): GroupNumbers['round'] {
  const target = (Math.floor(total / 100) + 1) * 100;
  const missing = target - total;
  const { year } = engine.fromDayNumber(today, calendar);
  const years = Math.ceil(missing / people.length) + 1;
  if (year + years > engine.yearRange(calendar).last) return undefined;
  // Every birthday that comes adds one year.
  const coming = people
    .flatMap(({ name, birth }) => {
      const from = engine.fromDayNumber(birth, calendar);
      return Array.from({ length: years + 1 }, (_, i) => ({
        name,
        day: birthdayIn(from, year + i, calendar),
      }));
    })
    .filter(({ day }) => day > today)
    .sort((a, b) => a.day - b.day);
  const found = coming[missing - 1];
  return found && { total: target, ...found };
}

function nextTwice(people: readonly Someone[], today: DayNumber): GroupNumbers['twice'] {
  let found: GroupNumbers['twice'];
  for (const older of people) {
    for (const younger of people) {
      const between = younger.birth - older.birth;
      const day = younger.birth + between;
      if (between <= 0 || day < today || day > engine.range.last) continue;
      if (!found || day < found.day) found = { older: older.name, younger: younger.name, day };
    }
  }
  return found;
}

/** The next day on which somebody has lived a round number of days. */
export function roundDays(birth: DayNumber, today: DayNumber) {
  const days = (Math.floor((today - birth) / 1000) + 1) * 1000;
  return { days, day: birth + days };
}
