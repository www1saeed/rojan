import { CALENDAR_KINDS } from '@rojan/calendar-core';
import {
  checkEvent,
  dayToIso,
  MAX_GROUP,
  MISSING_DAY_POLICIES,
  PERSON_KINDS,
  type PersonalEvent,
} from '@rojan/event-engine';
import type { Locale } from '@rojan/localization';
import { engine } from '../calendar';
import { fold } from '../search';
import { addressOf, decode, MOST } from './link';

const VERSION = 1;
/** Tells it from an event and from tasks. */
const KIND = 'people';
const MOST_PEOPLE = 200;

/** A list without names of the fields, so that as many as possible fit into a link. */
function short({ title, person, recurrence }: PersonalEvent) {
  const { calendar, anchor, missingDay } = recurrence!;
  return [
    title,
    CALENDAR_KINDS.indexOf(calendar),
    anchor.year,
    anchor.month,
    anchor.day,
    PERSON_KINDS.indexOf(person!.kind),
    person!.yearKnown ? 1 : 0,
    MISSING_DAY_POLICIES.indexOf(missingDay),
  ];
}

export interface PeopleCopy {
  /** The group they came from; missing if they are from several ones. */
  readonly group?: string;
  readonly people: readonly PersonalEvent[];
}

/** Notes are left out, because they are often not meant for others, such as ideas for a present. */
export function linkToPeople({ group, people }: PeopleCopy, locale: Locale) {
  const all = people.slice(0, MOST_PEOPLE).map(short);
  const address = (count: number) =>
    addressOf(
      { v: VERSION, k: KIND, ...(group ? { g: group } : {}), i: all.slice(0, count) },
      locale,
    );
  let count = all.length;
  while (count > 1 && address(count).length > MOST) count -= 1;
  return { url: address(count), left: people.length - count };
}

/** Reads what is behind the "#". It can come from anybody, so it is checked like a file. */
export function readSharedPeople(data: string, now: string): PeopleCopy | undefined {
  try {
    const { v, k, g, i } = decode(data) as Record<string, unknown>;
    if (v !== VERSION || k !== KIND || !Array.isArray(i)) return undefined;
    if (i.length === 0 || i.length > MOST_PEOPLE) return undefined;
    if (g !== undefined && (typeof g !== 'string' || !g.trim() || g.length > MAX_GROUP)) {
      return undefined;
    }
    const people = (i as unknown[][]).map((entry) => {
      const [title, calendar, year, month, day, kind, yearKnown, missing] = entry;
      const known = CALENDAR_KINDS[calendar as number]!;
      const anchor = { year: year as number, month: month as number, day: day as number };
      // A corrected lunar month may have lost its 30th day. The rule for missing days knows that.
      const length = engine.monthLength(known, anchor.year, anchor.month);
      const existing = known === 'lunar-hijri' && day === 30 ? Math.min(30, length) : anchor.day;
      const first = engine.toDayNumber({ ...anchor, calendar: known, day: existing });
      const date = dayToIso(engine, first);
      const checked = checkEvent(engine, {
        id: crypto.randomUUID(),
        title,
        startDate: date,
        endDate: date,
        recurrence: {
          frequency: 'yearly',
          interval: 1,
          calendar: known,
          anchor,
          missingDay: MISSING_DAY_POLICIES[missing as number],
          removed: [],
        },
        person: { kind: PERSON_KINDS[kind as number], yearKnown: yearKnown === 1 },
        createdAt: now,
        updatedAt: now,
      });
      if ('problem' in checked) throw new TypeError(checked.problem);
      return checked.value;
    });
    return { people, ...(g === undefined ? {} : { group: g.trim() }) };
  } catch {
    // Cut off, or not a link of Rojan.
    return undefined;
  }
}

/** Somebody can know the day without the year, so the year does not count. */
const identity = ({ title, person, recurrence }: PersonalEvent): string => {
  const { calendar, anchor } = recurrence!;
  return JSON.stringify([fold(title).trim(), person!.kind, calendar, anchor.month, anchor.day]);
};

/** Those that somebody does not have yet. */
export const newPeople = (
  shared: readonly PersonalEvent[],
  own: readonly PersonalEvent[],
): readonly PersonalEvent[] => {
  const known = new Set(own.filter(({ person }) => person).map(identity));
  return shared.filter((event) => !known.has(identity(event)));
};
