import type { CalendarKind, DayNumber } from '@rojan/calendar-core';
import { dayToIso } from '@rojan/event-engine';
import { createLocalizer } from '@rojan/localization';
import { engine } from './calendar';
import { daysOf, monthsOf } from './period';
import { digitsFor, type Settings } from './settings';

/** A month for MonthWidget.java. Lists have one entry per day, or the numbers of some days from 0. */
export interface WidgetMonth {
  readonly title: string;
  /** The same time in the other calendars. */
  readonly others: string;
  readonly first: string;
  /** Empty places before the first day. */
  readonly offset: number;
  readonly numbers: readonly string[];
  /** The days in the first of the other calendars. */
  readonly small: readonly string[];
  readonly red: readonly number[];
  /** Days with own events. */
  readonly dots: readonly number[];
}

/** The whole months from the one of the first day on, as far as they end by the last day. */
export function widgetMonths(
  settings: Settings,
  others: readonly CalendarKind[],
  [first, last]: readonly [DayNumber, DayNumber],
  isRed: (day: DayNumber) => boolean,
  hasEvent: (day: DayNumber) => boolean,
): readonly WidgetMonth[] {
  const { locale, primary, weekStart } = settings;
  const l10nFor = (calendar: CalendarKind) =>
    createLocalizer(locale, digitsFor(settings, calendar));
  const months: WidgetMonth[] = [];
  let { year, month } = engine.fromDayNumber(first, primary);
  for (;;) {
    const span = daysOf(primary, year, month);
    if (span.last > last) return months;
    const days = Array.from({ length: span.last - span.first + 1 }, (_, i) => span.first + i);
    const where = (test: (day: DayNumber) => boolean) =>
      days.flatMap((day, i) => (test(day) ? [i] : []));
    const numbers = (calendar: CalendarKind) =>
      days.map((day) => l10nFor(calendar).number(engine.fromDayNumber(day, calendar).day));
    months.push({
      title: l10nFor(primary).monthAndYear({ calendar: primary, year, month }),
      others: others
        .map((calendar) => `\u2068${monthsOf(l10nFor, calendar, span.first, span.last)}\u2069`)
        .join(' · '),
      first: dayToIso(engine, span.first),
      offset: (engine.weekday(span.first) - weekStart + 7) % 7,
      numbers: numbers(primary),
      small: others[0] ? numbers(others[0]) : [],
      red: where(isRed),
      dots: where(hasEvent),
    });
    [year, month] = month === 12 ? [year + 1, 1] : [year, month + 1];
  }
}
