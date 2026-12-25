import type { CalendarDate, CalendarKind, DayNumber } from '@rojan/calendar-core';
import { engine } from '../../calendar';

export type PartKey =
  | 'base.solar-hijri'
  | 'base.gregorian'
  | 'years'
  | 'leap.solar-hijri'
  | 'leap.gregorian'
  | 'months'
  | 'monthStart'
  | 'day'
  | 'dayMinusOne';

/** One line of the sum that leads from a date to its day number. */
export interface Part {
  readonly key: PartKey;
  readonly value: number;
}

const daysBeforeMonth = ({ calendar, year, month }: CalendarDate): number =>
  engine.toDayNumber({ calendar, year, month, day: 1 }) -
  engine.toDayNumber({ calendar, year, month: 1, day: 1 });

/** The day number of a date as a sum. It is calculated here on its own; the tests compare both. */
export function partsOf(date: CalendarDate): readonly Part[] {
  const { calendar, year, day } = date;
  if (calendar === 'lunar-hijri') {
    return [
      { key: 'monthStart', value: engine.toDayNumber({ ...date, day: 1 }) },
      { key: 'dayMinusOne', value: day - 1 },
    ];
  }
  const before = year - 1;
  const solar = calendar === 'solar-hijri';
  return [
    // The day before the first day of the year 1.
    { key: `base.${calendar}`, value: solar ? 1_948_319 : 1_721_425 },
    { key: 'years', value: 365 * before },
    {
      key: `leap.${calendar}`,
      value: solar
        ? Math.floor((8 * year + 21) / 33)
        : Math.floor(before / 4) - Math.floor(before / 100) + Math.floor(before / 400),
    },
    { key: 'months', value: daysBeforeMonth(date) },
    { key: 'day', value: day },
  ];
}

/** The way back: which day of which year, and then which month. */
export function wayBack(dayNumber: DayNumber, calendar: CalendarKind) {
  const date = engine.fromDayNumber(dayNumber, calendar);
  const start = engine.toDayNumber({ calendar, year: date.year, month: 1, day: 1 });
  return { date, start, dayOfYear: dayNumber - start + 1, before: daysBeforeMonth(date) };
}

export interface Month {
  readonly date: CalendarDate;
  readonly start: DayNumber;
  readonly length: number;
}

/** The months that a span of days touches. */
export function monthsBetween(from: DayNumber, to: DayNumber, calendar: CalendarKind): Month[] {
  const months: Month[] = [];
  let date: CalendarDate = { ...engine.fromDayNumber(from, calendar), day: 1 };
  for (;;) {
    const start = engine.toDayNumber(date);
    if (start > to) return months;
    const length = engine.monthLength(calendar, date.year, date.month);
    months.push({ date, start, length });
    if (start + length > to) return months;
    date = engine.fromDayNumber(start + length, calendar);
  }
}
