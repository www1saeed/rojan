import type { DateStatus, DayNumber } from '@rojan/calendar-core';
import { prayerTimes, type NightRule, type Place, type PrayerMethod } from '@rojan/prayer-times';
import { engine, eventCalendar } from '../calendar';
import type { ImsakMinutes } from '../settings';

const RAMADAN = 9;
export interface Ramadan {
  /** Lunar year. */
  readonly year: number;
  readonly first: DayNumber;
  readonly length: number;
  /** How certain the first day is. */
  readonly status: DateStatus | undefined;
}

const firstOf = (year: number, month: number): DayNumber =>
  engine.toDayNumber({ calendar: 'lunar-hijri', year, month, day: 1 });

export function ramadanOf(year: number): Ramadan {
  const first = firstOf(year, RAMADAN);
  return {
    year,
    first,
    length: firstOf(year, RAMADAN + 1) - first,
    status: engine.fromDayNumber(first, 'lunar-hijri').status,
  };
}
/** The one that is on, or else the next one. */
export function ramadanAt(day: DayNumber): Ramadan {
  const { year, month } = engine.fromDayNumber(day, 'lunar-hijri');
  return ramadanOf(month <= RAMADAN ? year : year + 1);
}
export const isRamadan = (day: DayNumber): boolean =>
  engine.fromDayNumber(day, 'lunar-hijri').month === RAMADAN;

export interface FastingDay {
  /** From 1 to 30. */
  readonly number: number;
  readonly day: DayNumber;
  /** When the fast begins and ends, in milliseconds. Missing where the sun does not set or rise. */
  readonly sahar?: number;
  readonly iftar?: number;
  /** The night that begins with this evening is a night of Qadr, by the calendar of Iran. */
  readonly qadr: boolean;
}

export function fastingDays(
  { first, length }: Ramadan,
  options: { place: Place; method: PrayerMethod; rule: NightRule; imsak: ImsakMinutes },
): readonly FastingDay[] {
  const { place, method, rule, imsak } = options;
  const nights = new Set(
    eventCalendar
      .between(first, first + length - 1)
      .filter(({ event }) => event.id.startsWith('ir-qadr-night'))
      .map(({ day }) => day),
  );
  return Array.from({ length }, (_, i) => {
    const day = first + i;
    const times = prayerTimes(engine.fromDayNumber(day, 'gregorian'), place, method, rule);
    const at = (name: string) => times.find((time) => time.name === name)?.at;
    const [fajr, iftar] = [at('fajr'), at('maghrib')];
    return {
      number: i + 1,
      day,
      ...(fajr !== undefined && iftar !== undefined ? { sahar: fajr - imsak * 60_000, iftar } : {}),
      qadr: nights.has(day),
    };
  });
}

/** What comes next: the end of the meal before dawn, or the meal in the evening. */
export function nextMeal(days: readonly FastingDay[], now: number) {
  for (const { sahar, iftar } of days) {
    if (sahar !== undefined && sahar > now) return { kind: 'sahar', at: sahar } as const;
    if (iftar !== undefined && iftar > now) return { kind: 'iftar', at: iftar } as const;
  }
  return undefined;
}
