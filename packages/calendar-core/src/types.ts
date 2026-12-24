export type CalendarKind = 'solar-hijri' | 'gregorian' | 'lunar-hijri';

export const CALENDAR_KINDS: readonly CalendarKind[] = ['solar-hijri', 'gregorian', 'lunar-hijri'];

/**
 * How trustworthy a date is. Only lunar-hijri dates carry a status, because only they depend on
 * announcements that a formula cannot predict.
 */
export type DateStatus = 'official' | 'calculated' | 'provisional' | 'unknown';

/** A calendar day without a time or time zone. */
export interface CivilDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

export interface CalendarDate extends CivilDate {
  readonly calendar: CalendarKind;
  readonly status?: DateStatus;
  readonly sourceId?: string;
}

/**
 * Julian Day Number of a civil day. This is the shared absolute day reference: every conversion
 * goes through it, so no calendar needs to know another one.
 */
export type DayNumber = number;

/** 0 = Sunday … 6 = Saturday. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** One lunar month whose first day and length were announced by a documented source. */
export interface LunarMonthRecord {
  readonly year: number;
  readonly month: number;
  /** Gregorian date of the first day of the month. */
  readonly start: CivilDate;
  readonly length: 29 | 30;
  readonly status: 'official' | 'provisional';
  readonly sourceId: string;
}
