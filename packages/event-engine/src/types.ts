import type { CalendarKind, CivilDate, Weekday } from '@rojan/calendar-core';

/** Gregorian calendar day as YYYY-MM-DD. */
export type IsoDate = string;
/** Wall-clock time as HH:MM, 00:00 to 23:59. */
export type ClockTime = string;

export type Frequency = 'daily' | 'weekly' | 'monthly' | 'yearly';
export const FREQUENCIES: readonly Frequency[] = ['daily', 'weekly', 'monthly', 'yearly'];

/** What happens in a month that lacks the day, such as 30 Esfand in a common year. */
export type MissingDayPolicy = 'last-valid-day' | 'next-valid-day' | 'skip';
export const MISSING_DAY_POLICIES: readonly MissingDayPolicy[] = [
  'last-valid-day',
  'next-valid-day',
  'skip',
];

/** "The first Monday" or, with -1, "the last Friday" of a month. A month can lack a fifth one. */
export interface MonthPosition {
  readonly nth: (typeof MONTH_POSITIONS)[number];
  readonly weekday: Weekday;
}
export const MONTH_POSITIONS = [1, 2, 3, 4, 5, -1] as const;

export interface Recurrence {
  readonly frequency: Frequency;
  /** 1 = every, 2 = every other, … */
  readonly interval: number;
  /** Months and years are counted in this calendar. */
  readonly calendar: CalendarKind;
  /**
   * First date in that calendar. For monthly and yearly events this date decides, not startDate, so
   * a corrected lunar month moves the event.
   */
  readonly anchor: CivilDate;
  readonly missingDay: MissingDayPolicy;
  /**
   * For weekly events on several days. The days are in ascending order and include the day of
   * startDate. With an interval, it matters on which day a week begins.
   */
  readonly week?: { readonly days: readonly Weekday[]; readonly start: Weekday };
  /** For monthly and yearly events: this day of the month instead of the one of the anchor. */
  readonly position?: MonthPosition;
  /** Without an end, the event repeats for good. A skipped day does not use up the count. */
  readonly end?: { readonly count: number } | { readonly until: IsoDate };
  /**
   * Steps of the series that were removed; step 0 is the first one. Steps stay valid if a lunar
   * month is corrected, whereas dates would not.
   */
  readonly removed: readonly number[];
}

export const DAY_MINUTES = 1440;
export const MAX_REMINDERS = 10;
/** Four weeks. */
export const MAX_REMINDER_MINUTES = 28 * DAY_MINUTES;

export const PERSON_KINDS = ['birthday', 'anniversary'] as const;

/** Marks a yearly all-day series that counts years: the anchor is the day of the birth. */
export interface Person {
  readonly kind: (typeof PERSON_KINDS)[number];
  /** Without it, the year of the anchor means nothing and there is no age. */
  readonly yearKnown: boolean;
  /** One of the groups that the app knows, or the name that the user gave to another one. */
  readonly group?: string;
}

export interface PersonalEvent {
  readonly id: string;
  readonly title: string;
  readonly description?: string;
  readonly location?: string;
  readonly categoryId?: string;
  /** First and last day. A single event stays on its day, whatever happens to lunar data. */
  readonly startDate: IsoDate;
  readonly endDate: IsoDate;
  /** Absent for all-day events. */
  readonly time?: {
    readonly start: ClockTime;
    readonly end: ClockTime;
    /** IANA name; the times are wall-clock times in this zone. */
    readonly zone: string;
  };
  readonly recurrence?: Recurrence;
  /** The title is then the name only. */
  readonly person?: Person;
  /**
   * Minutes before the start, in descending order. An all-day event starts at 00:00 where the user
   * is; -540 means 09:00 on that day.
   */
  readonly reminders?: readonly number[];
  /** UTC timestamps in ISO format. */
  readonly createdAt: string;
  readonly updatedAt: string;
}

export const CATEGORY_COLORS = ['blue', 'green', 'orange', 'purple', 'pink', 'grey'] as const;

export interface Category {
  readonly id: string;
  readonly name: string;
  readonly color: (typeof CATEGORY_COLORS)[number];
}

export const MAX_STEPS = 100;

/** One line of the checklist of a task. */
export interface Step {
  readonly id: string;
  readonly text: string;
  readonly done: boolean;
}

/** Something to do, with or without a day. */
export interface Task {
  readonly id: string;
  readonly title: string;
  readonly notes?: string;
  readonly listId?: string;
  /** The day until which it is to be done. */
  readonly due?: IsoDate;
  /** Only with a day. */
  readonly time?: { readonly at: ClockTime; readonly zone: string };
  /** Minutes before, as for events: -540 is 09:00 on a day without a time. Only with a day. */
  readonly reminder?: number;
  /** Only with a day, which is the first one of the series. A finished step moves the day and the rule. */
  readonly recurrence?: Recurrence;
  readonly steps?: readonly Step[];
  /** UTC timestamp; missing while it is open. */
  readonly doneAt?: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface TaskList {
  readonly id: string;
  readonly name: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** A checklist to begin a task with. */
export interface Template {
  readonly id: string;
  readonly title: string;
  readonly items: readonly string[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** A text that was used for a task or an item, offered again while typing. "updatedAt" is its last use. */
export type Phrase = TaskList;

/** What the user has noted about one day of Ramadan. */
export interface Fast {
  /** Made from the date, so that two devices mean the same day. */
  readonly id: string;
  readonly date: IsoDate;
  readonly state: 'fasted' | 'missed';
  /** Only for a missed day: when the user has caught up on it. */
  readonly madeUp?: IsoDate;
  readonly createdAt: string;
  readonly updatedAt: string;
}
/** Days of fasting to be made up of which nobody knows the date, for example from long ago. */
export interface OwedFasts {
  readonly id: typeof OWED_ID;
  /** At least 1. */
  readonly count: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}
export const OWED_ID = 'fasts-owed';
/** More than a hundred years of Ramadan. */
export const MOST_OWED = 3000;
export type FastRecord = Fast | OwedFasts;
export const fastId = (date: IsoDate): string => `fast-${date}`;

/** What is left of a deleted event, category, task, list, phrase, template or fast, so that another device can delete it, too. */
export interface Deletion {
  readonly id: string;
  readonly deletedAt: string;
}

export interface PersonalData {
  readonly events: readonly PersonalEvent[];
  readonly categories: readonly Category[];
  /** Missing if there are none. */
  readonly tasks?: readonly Task[];
  readonly lists?: readonly TaskList[];
  readonly phrases?: readonly Phrase[];
  readonly templates?: readonly Template[];
  readonly fasts?: readonly FastRecord[];
  /** Missing if nothing was deleted. */
  readonly deletions?: readonly Deletion[];
}
