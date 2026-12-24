import type {
  CalendarDate,
  CalendarEngine,
  CalendarKind,
  DayNumber,
  Weekday,
} from '@rojan/calendar-core';
import { easterSunday, type EasterKind } from './easter';

/** The same day every year. */
export interface FixedRule {
  readonly calendar: CalendarKind;
  readonly month: number;
  /** "last" is the 29th or 30th, depending on the month. */
  readonly day: number | 'last';
}

/** A weekday in a part of the year, such as the last Friday of Ramadan. */
export interface WeekdayRule {
  readonly calendar: CalendarKind;
  readonly month: number;
  readonly weekday: Weekday;
  /**
   * The first such weekday on this day of the month or later: 1 is the first of the month, 8 the
   * second one. It may fall into the next month. "last" is the last one of the month.
   */
  readonly from: number | 'last';
  /** Days from that weekday to the occasion, such as -1 for its eve. */
  readonly offset?: number;
}

/** A number of days from Easter Sunday. */
export interface EasterRule {
  readonly easter: EasterKind;
  readonly offset: number;
}

export type EventRule = FixedRule | WeekdayRule | EasterRule;
/** Rules whose day has to be worked out for each year. */
export type MovableRule = WeekdayRule | EasterRule;

export const isFixed = (rule: EventRule): rule is FixedRule => 'day' in rule;

/** The date that decides whether a movable rule applies to a day; undefined if it does not. */
export function movableDate(
  engine: CalendarEngine,
  rule: MovableRule,
  day: DayNumber,
): CalendarDate | undefined {
  const base = day - (rule.offset ?? 0);
  if ('easter' in rule) {
    if (engine.weekday(base) !== 0) return undefined;
    const date = engine.fromDayNumber(base, 'gregorian');
    return base === easterSunday(engine, rule.easter, date.year) ? date : undefined;
  }
  if (engine.weekday(base) !== rule.weekday) return undefined;
  const { calendar, month, from } = rule;
  const date = engine.fromDayNumber(base, calendar);
  if (from === 'last') {
    const length = engine.monthLength(calendar, date.year, date.month);
    return date.month === month && date.day + 7 > length ? date : undefined;
  }
  // The seven days may run into the next year.
  const year = month === 12 && date.month === 1 ? date.year - 1 : date.year;
  const start = engine.toDayNumber({ calendar, year, month, day: from });
  return base >= start && base < start + 7 ? date : undefined;
}
