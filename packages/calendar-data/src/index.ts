import {
  CALENDAR_KINDS,
  createCalendarEngine,
  type CalendarDate,
  type CalendarEngine,
  type DateStatus,
  type DayNumber,
  type LunarMonthRecord,
} from '@rojan/calendar-core';
import holidays from '../../../data/holidays/iran/holidays.json';
import lunarMonths from '../../../data/lunar-hijri/iran-months.json';
import manifest from '../../../data/manifest.json';
import occasions from '../../../data/occasions/iran/occasions.json';
import sources from '../../../data/sources/sources.json';
import { isFixed, movableDate, type EventRule, type FixedRule, type MovableRule } from './rules';

export { newYearMoment, type NewYearMoment } from './new-year';
export type { EasterRule, EventRule, FixedRule, WeekdayRule } from './rules';

export type EventCategory =
  | 'national'
  | 'religious'
  | 'ancient'
  | 'international'
  | 'christian'
  /** Days of a trade, a profession or an industry. */
  | 'professional';
export const EVENT_CATEGORIES: readonly EventCategory[] = [
  'national',
  'religious',
  'ancient',
  'international',
  'christian',
  'professional',
];

/** An occasion described by its rule, not by a date in one particular year. */
export interface CalendarEvent {
  readonly id: string;
  readonly title: { readonly fa: string; readonly en: string; readonly de: string };
  readonly rule: EventRule;
  /**
   * First solar-hijri year for which a source supports the rule; only for fixed solar days. They are
   * the only ones known outside the covered years.
   */
  readonly since?: number;
  readonly category: EventCategory;
  readonly isHoliday: boolean;
  /** Whether a primary source confirms that this is an official occasion. */
  readonly isOfficial: boolean;
  readonly sourceIds: readonly string[];
}

/** An occasion on a concrete day. */
export interface EventOccurrence {
  readonly event: CalendarEvent;
  readonly day: DayNumber;
  /** Status of the date itself; undefined if the calendar has no uncertainty. */
  readonly dateStatus?: DateStatus;
  /** After the covered years: the law can still change until then. */
  readonly expected?: true;
}

export interface DataSource {
  readonly id: string;
  readonly name: string;
  readonly publisher?: string;
  readonly url: string;
  readonly license: string;
  readonly authority: 'primary' | 'secondary';
  readonly retrievedAt: string;
  readonly notes?: string;
}

export interface CalendarDataSet {
  readonly dataVersion: string;
  readonly supportedRange: { readonly firstYear: number; readonly lastYear: number };
  readonly events: readonly CalendarEvent[];
  readonly lunarMonths: readonly LunarMonthRecord[];
  readonly sources: readonly DataSource[];
}

/**
 * The data shipped with the app. "pnpm data:validate" checks the files against their JSON schemas,
 * which is what justifies the type assertion here.
 */
export const bundledData = {
  dataVersion: manifest.dataVersion,
  supportedRange: manifest.supportedRange,
  events: [...holidays.events, ...occasions.events],
  lunarMonths: lunarMonths.months,
  sources: sources.sources,
} as unknown as CalendarDataSet;

export interface EventCalendar {
  /** Solar-hijri years for which event data exists. */
  readonly supportedRange: CalendarDataSet['supportedRange'];
  /**
   * Whether the event data covers this day. If not, there are only occasions with "since", and an
   * empty result says nothing.
   */
  covers(day: DayNumber): boolean;
  /** Occasions of a day, holidays first. */
  on(day: DayNumber): EventOccurrence[];
  /** Occurrences from the first to the last day, both included. */
  between(first: DayNumber, last: DayNumber): EventOccurrence[];
}

export function createEventCalendar(engine: CalendarEngine, data: CalendarDataSet): EventCalendar {
  const { firstYear, lastYear } = data.supportedRange;
  const first = engine.toDayNumber({ calendar: 'solar-hijri', year: firstYear, month: 1, day: 1 });
  const last =
    engine.toDayNumber({ calendar: 'solar-hijri', year: lastYear + 1, month: 1, day: 1 }) - 1;

  const covers = (day: DayNumber): boolean => day >= first && day <= last;

  const matches = (rule: FixedRule, date: CalendarDate): boolean =>
    rule.day === 'last'
      ? date.day === engine.monthLength(date.calendar, date.year, date.month)
      : rule.day === date.day;

  // Grouped by month, so that a day is converted once per calendar and not once per event.
  const byMonth = new Map<string, { event: CalendarEvent; rule: FixedRule }[]>();
  const movable: { event: CalendarEvent; rule: MovableRule }[] = [];
  const lasting: { event: CalendarEvent; rule: FixedRule; since: number }[] = [];
  for (const event of data.events) {
    const { rule } = event;
    if (!isFixed(rule)) {
      movable.push({ event, rule });
      continue;
    }
    if (event.since !== undefined) lasting.push({ event, rule, since: event.since });
    const key = `${rule.calendar}-${rule.month}`;
    byMonth.set(key, [...(byMonth.get(key) ?? []), { event, rule }]);
  }
  const occurrence = (event: CalendarEvent, day: DayNumber, { status }: CalendarDate) => ({
    event,
    day,
    ...(status ? { dateStatus: status } : {}),
  });

  /** What is known about a day for which there is no complete data. */
  const outside = (day: DayNumber): EventOccurrence[] => {
    if (day < engine.range.first || day > engine.range.last) return [];
    const date = engine.fromDayNumber(day, 'solar-hijri');
    return lasting
      .filter(
        ({ rule, since }) => date.year >= since && rule.month === date.month && matches(rule, date),
      )
      .map(({ event }) => ({ event, day, ...(day > last ? { expected: true as const } : {}) }));
  };

  const on = (day: DayNumber): EventOccurrence[] => {
    if (!covers(day)) return outside(day);
    const found: EventOccurrence[] = CALENDAR_KINDS.flatMap((calendar) => {
      const date = engine.fromDayNumber(day, calendar);
      return (byMonth.get(`${calendar}-${date.month}`) ?? [])
        .filter(({ rule }) => matches(rule, date))
        .map(({ event }) => occurrence(event, day, date));
    });
    for (const { event, rule } of movable) {
      const date = movableDate(engine, rule, day);
      if (date) found.push(occurrence(event, day, date));
    }
    return found.sort((a, b) => Number(b.event.isHoliday) - Number(a.event.isHoliday));
  };

  return {
    supportedRange: data.supportedRange,
    covers,
    on,
    between(from, to) {
      const occurrences: EventOccurrence[] = [];
      const { range } = engine;
      for (let day = Math.max(from, range.first); day <= Math.min(to, range.last); day += 1) {
        occurrences.push(...on(day));
      }
      return occurrences;
    },
  };
}

export const createBundledEngine = (): CalendarEngine =>
  createCalendarEngine({ lunarMonths: bundledData.lunarMonths });
