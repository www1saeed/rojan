import {
  CALENDAR_KINDS,
  createCalendarEngine,
  type CalendarDate,
  type CalendarEngine,
  type CalendarKind,
  type DateStatus,
  type DayNumber,
  type LunarMonthRecord,
} from '@rojan/calendar-core';
import holidays from '../../../data/holidays/iran/holidays.json';
import lunarMonths from '../../../data/lunar-hijri/iran-months.json';
import manifest from '../../../data/manifest.json';
import occasions from '../../../data/occasions/iran/occasions.json';
import sources from '../../../data/sources/sources.json';

export type EventCategory =
  | 'national'
  | 'religious'
  | 'ancient'
  | 'international'
  /** Days of a trade, a profession or an industry. */
  | 'professional';
export const EVENT_CATEGORIES: readonly EventCategory[] = [
  'national',
  'religious',
  'ancient',
  'international',
  'professional',
];

/** An occasion described by its rule, not by a date in one particular year. */
export interface CalendarEvent {
  readonly id: string;
  readonly title: { readonly fa: string; readonly en: string; readonly de: string };
  readonly rule: {
    readonly calendar: CalendarKind;
    readonly month: number;
    /** "last" is the 29th or 30th, depending on the month. */
    readonly day: number | 'last';
  };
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
  /** Whether the event data covers this day. If not, an empty result says nothing. */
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

  const matches = ({ rule }: CalendarEvent, date: CalendarDate): boolean =>
    rule.day === 'last'
      ? date.day === engine.monthLength(date.calendar, date.year, date.month)
      : rule.day === date.day;

  // Grouped by month, so that a day is converted once per calendar and not once per event.
  const byMonth = new Map<string, CalendarEvent[]>();
  for (const event of data.events) {
    const key = `${event.rule.calendar}-${event.rule.month}`;
    byMonth.set(key, [...(byMonth.get(key) ?? []), event]);
  }

  const on = (day: DayNumber): EventOccurrence[] => {
    if (!covers(day)) return [];
    const found = CALENDAR_KINDS.flatMap((calendar) => {
      const date = engine.fromDayNumber(day, calendar);
      return (byMonth.get(`${calendar}-${date.month}`) ?? [])
        .filter((event) => matches(event, date))
        .map((event) => ({ event, day, ...(date.status ? { dateStatus: date.status } : {}) }));
    });
    return found.sort((a, b) => Number(b.event.isHoliday) - Number(a.event.isHoliday));
  };

  return {
    supportedRange: data.supportedRange,
    covers,
    on,
    between(from, to) {
      const occurrences: EventOccurrence[] = [];
      for (let day = Math.max(from, first); day <= Math.min(to, last); day += 1) {
        occurrences.push(...on(day));
      }
      return occurrences;
    },
  };
}

export const createBundledEngine = (): CalendarEngine =>
  createCalendarEngine({ lunarMonths: bundledData.lunarMonths });
