import { InvalidDateError, UnsupportedDateError } from './errors';
import {
  dayNumberToGregorian,
  gregorianMonthLength,
  gregorianToDayNumber,
  isGregorianLeapYear,
} from './gregorian';
import { createLunarHijriCalendar } from './lunar-hijri';
import { mod } from './math';
import {
  dayNumberToSolarHijri,
  isSolarHijriLeapYear,
  solarHijriMonthLength,
  solarHijriToDayNumber,
} from './solar-hijri';
import type {
  CalendarDate,
  CalendarKind,
  CivilDate,
  DayNumber,
  LunarMonthRecord,
  Weekday,
} from './types';

/** Solar-hijri years for which the reference tests verify the leap-year cycle. */
export const SUPPORTED_SOLAR_YEARS = { first: 1200, last: 1500 } as const;

const FIRST_DAY = solarHijriToDayNumber({ year: SUPPORTED_SOLAR_YEARS.first, month: 1, day: 1 });
const LAST_DAY =
  solarHijriToDayNumber({ year: SUPPORTED_SOLAR_YEARS.last + 1, month: 1, day: 1 }) - 1;

export interface CalendarEngine {
  /** First and last supported day. */
  readonly range: { readonly first: DayNumber; readonly last: DayNumber };
  /** Years for which every day, and every day of the surrounding weeks, is supported. */
  yearRange(calendar: CalendarKind): { readonly first: number; readonly last: number };
  isValid(date: CalendarDate): boolean;
  isLeapYear(calendar: CalendarKind, year: number): boolean;
  monthLength(calendar: CalendarKind, year: number, month: number): number;
  /** @throws InvalidDateError, UnsupportedDateError */
  toDayNumber(date: CalendarDate): DayNumber;
  /** @throws UnsupportedDateError */
  fromDayNumber(dayNumber: DayNumber, calendar: CalendarKind): CalendarDate;
  convert(date: CalendarDate, calendar: CalendarKind): CalendarDate;
  weekday(dayNumber: DayNumber): Weekday;
  addDays(date: CalendarDate, days: number): CalendarDate;
  /** Moves by whole months. A day that the target month lacks becomes its last day. */
  addMonths(date: CalendarDate, months: number): CalendarDate;
  /** Negative, zero or positive, as for Array.prototype.sort. Works across calendars. */
  compare(a: CalendarDate, b: CalendarDate): number;
  /** Seven consecutive days that contain the given day. */
  week(dayNumber: DayNumber, weekStart: Weekday): DayNumber[];
  /** The weeks that cover a month, including the adjacent days needed to complete them. */
  monthWeeks(
    calendar: CalendarKind,
    year: number,
    month: number,
    weekStart: Weekday,
  ): DayNumber[][];
  /** ISO 8601 week number. */
  isoWeek(dayNumber: DayNumber): { readonly year: number; readonly week: number };
}

export interface CalendarEngineOptions {
  /** Announced lunar months; they take precedence over the calculation. */
  readonly lunarMonths?: readonly LunarMonthRecord[];
}

const weekday = (dayNumber: DayNumber): Weekday => mod(dayNumber + 1, 7) as Weekday;

export function createCalendarEngine(options: CalendarEngineOptions = {}): CalendarEngine {
  const lunar = createLunarHijriCalendar(options.lunarMonths);

  const assertSupported = (dayNumber: DayNumber): DayNumber => {
    if (!Number.isInteger(dayNumber) || dayNumber < FIRST_DAY || dayNumber > LAST_DAY) {
      throw new UnsupportedDateError(`Day ${dayNumber} is outside the supported range`);
    }
    return dayNumber;
  };

  const monthLength = (calendar: CalendarKind, year: number, month: number): number => {
    if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
      throw new InvalidDateError(`No month ${year}/${month} in the ${calendar} calendar`);
    }
    switch (calendar) {
      case 'gregorian':
        return gregorianMonthLength(year, month);
      case 'solar-hijri':
        return solarHijriMonthLength(year, month);
      case 'lunar-hijri':
        return lunar.monthLength(year, month);
    }
  };

  const toDayNumberUnchecked = (calendar: CalendarKind, date: CivilDate): DayNumber => {
    switch (calendar) {
      case 'gregorian':
        return gregorianToDayNumber(date);
      case 'solar-hijri':
        return solarHijriToDayNumber(date);
      case 'lunar-hijri':
        return lunar.toDayNumber(date);
    }
  };

  const toDayNumber = (date: CalendarDate): DayNumber => {
    const { calendar, year, month, day } = date;
    if (!Number.isInteger(day) || day < 1 || day > monthLength(calendar, year, month)) {
      throw new InvalidDateError(`No day ${year}/${month}/${day} in the ${calendar} calendar`);
    }
    return assertSupported(toDayNumberUnchecked(calendar, date));
  };

  const fromDayNumber = (dayNumber: DayNumber, calendar: CalendarKind): CalendarDate => {
    assertSupported(dayNumber);
    switch (calendar) {
      case 'gregorian':
        return { calendar, ...dayNumberToGregorian(dayNumber) };
      case 'solar-hijri':
        return { calendar, ...dayNumberToSolarHijri(dayNumber) };
      case 'lunar-hijri':
        return { calendar, ...lunar.fromDayNumber(dayNumber) };
    }
  };

  const week = (dayNumber: DayNumber, weekStart: Weekday): DayNumber[] => {
    const first = dayNumber - mod(weekday(dayNumber) - weekStart, 7);
    return Array.from({ length: 7 }, (_, i) => first + i);
  };

  return {
    range: { first: FIRST_DAY, last: LAST_DAY },
    yearRange: (calendar) => ({
      first: fromDayNumber(FIRST_DAY + 7, calendar).year + 1,
      last: fromDayNumber(LAST_DAY - 7, calendar).year - 1,
    }),
    isValid(date) {
      try {
        toDayNumber(date);
        return true;
      } catch {
        return false;
      }
    },
    isLeapYear(calendar, year) {
      switch (calendar) {
        case 'gregorian':
          return isGregorianLeapYear(year);
        case 'solar-hijri':
          return isSolarHijriLeapYear(year);
        case 'lunar-hijri':
          return (
            lunar.toDayNumber({ year: year + 1, month: 1, day: 1 }) -
              lunar.toDayNumber({ year, month: 1, day: 1 }) >
            354
          );
      }
    },
    monthLength,
    toDayNumber,
    fromDayNumber,
    convert: (date, calendar) => fromDayNumber(toDayNumber(date), calendar),
    weekday,
    addDays: (date, days) => fromDayNumber(toDayNumber(date) + days, date.calendar),
    addMonths(date, months) {
      toDayNumber(date);
      const index = date.year * 12 + date.month - 1 + months;
      const year = Math.floor(index / 12);
      const month = mod(index, 12) + 1;
      const day = Math.min(date.day, monthLength(date.calendar, year, month));
      // Go through the day number, so that the status belongs to the new date.
      return fromDayNumber(
        toDayNumber({ calendar: date.calendar, year, month, day }),
        date.calendar,
      );
    },
    compare: (a, b) => toDayNumber(a) - toDayNumber(b),
    week,
    monthWeeks(calendar, year, month, weekStart) {
      const first = toDayNumberUnchecked(calendar, { year, month, day: 1 });
      const last = first + monthLength(calendar, year, month) - 1;
      const weeks: DayNumber[][] = [];
      for (let day = first; week(day, weekStart)[0]! <= last; day += 7) {
        weeks.push(week(day, weekStart));
      }
      return weeks;
    },
    isoWeek(dayNumber) {
      // The Thursday of a week decides which year the week belongs to.
      const thursday = week(dayNumber, 1)[3]!;
      const { year } = dayNumberToGregorian(thursday);
      const newYear = gregorianToDayNumber({ year, month: 1, day: 1 });
      return { year, week: Math.floor((thursday - newYear) / 7) + 1 };
    },
  };
}
