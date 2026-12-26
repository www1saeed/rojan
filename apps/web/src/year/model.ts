import type { DayNumber } from '@rojan/calendar-core';
import type { EventOccurrence } from '@rojan/calendar-data';
import { engine, eventCalendar } from '../calendar';
import { CALENDAR_YEARS } from '../pages/addresses';
import { daysOf } from '../period';

/** The year that people look for: from winter on, that is the next one, as far as there is one. */
export function wantedYear(today: DayNumber): number {
  const { year, month } = engine.fromDayNumber(today, 'solar-hijri');
  const wanted = month >= 10 ? year + 1 : year;
  return Math.min(Math.max(wanted, CALENDAR_YEARS[0]!), CALENDAR_YEARS.at(-1)!);
}

export interface SolarYear {
  readonly year: number;
  readonly first: DayNumber;
  readonly last: DayNumber;
  readonly leap: boolean;
  readonly holidays: readonly EventOccurrence[];
  /** Days that are holidays, and those among them that are Fridays. */
  readonly days: number;
  readonly fridays: number;
}

/** A solar year with all of its public holidays, whatever the settings are. */
export function solarYear(year: number): SolarYear {
  const { first, last } = daysOf('solar-hijri', year);
  const holidays = eventCalendar.between(first, last).filter(({ event }) => event.isHoliday);
  const days = [...new Set(holidays.map(({ day }) => day))];
  return {
    year,
    first,
    last,
    leap: engine.isLeapYear('solar-hijri', year),
    holidays,
    days: days.length,
    fridays: days.filter((day) => engine.weekday(day) === 5).length,
  };
}
