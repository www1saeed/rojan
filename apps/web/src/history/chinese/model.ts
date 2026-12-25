import type { DayNumber } from '@rojan/calendar-core';
import { newMoon, sunAt, SYNODIC_MONTH } from '@rojan/calendar-core/astronomy';
import { engine } from '../../calendar';

/** The years for which the results were compared with the tables of the Hong Kong Observatory. */
export const FIRST_YEAR = 1901;
export const LAST_YEAR = 2099;

export interface ChineseMonth {
  /** From 1 to 12; a leap month has the number of the one before it. */
  readonly month: number;
  readonly leap: boolean;
  readonly start: DayNumber;
  readonly length: number;
}
export interface SolarTerm {
  /** Ecliptic longitude of the sun, a multiple of 30 degrees. */
  readonly longitude: number;
  readonly day: DayNumber;
}

const gregorian = (year: number, month: number, day: number): DayNumber =>
  engine.toDayNumber({ calendar: 'gregorian', year, month, day });

/** Since 1929, the time of the meridian 120° east counts, before it that of Peking (116°25′). */
const MODERN = gregorian(1929, 1, 1);
const zone = (julianDate: number) =>
  julianDate + (julianDate < MODERN ? 465 + 40 / 60 : 480) / 1440;
/**
 * Close to midnight, a minute decides about the day. Of the 2461 months from 1901 to 2100, five begin
 * on another day or have another number in the tables of the Hong Kong Observatory. There, the new
 * moon or the position of the sun is less than eight minutes from midnight, and the tables count.
 */
const MOON_FIXES = new Map([
  [gregorian(1906, 4, 23), 1],
  [gregorian(2057, 9, 29), -1],
  [gregorian(2097, 8, 8), -1],
]);
const SUN_FIXES = new Map([
  [gregorian(1917, 4, 20), 1],
  [gregorian(1922, 7, 23), 1],
]);
const dayAt = (julianDate: number, fixes: ReadonlyMap<DayNumber, number>): DayNumber => {
  const day = Math.floor(zone(julianDate) + 0.5);
  return day + (fixes.get(day) ?? 0);
};

const moonDay = (number: number) => dayAt(newMoon(number), MOON_FIXES);

const REFERENCE = 2451550.1;
/** The first day of the month in which a day lies. It is the day of the new moon. */
function monthNumber(day: DayNumber): number {
  let number = Math.round((day - REFERENCE) / SYNODIC_MONTH) + 1;
  while (moonDay(number) > day) number -= 1;
  return number;
}

/** The day on which the sun reaches a longitude, near a day that is only roughly right. */
function solarTerm(longitude: number, near: DayNumber): DayNumber {
  let time = near;
  for (let i = 0; i < 6; i += 1)
    time += (((longitude - sunAt(time).longitude + 540) % 360) - 180) * 1.0146;
  return dayAt(time, SUN_FIXES);
}

/** The months from the one with a winter solstice to the one before the next winter solstice. */
function solsticeYear(year: number) {
  const solstice = gregorian(year - 1, 12, 22);
  const terms: SolarTerm[] = Array.from({ length: 13 }, (_, i) => {
    const longitude = (270 + i * 30) % 360;
    return { longitude, day: solarTerm(longitude, solstice + i * 30.44) };
  });
  const first = monthNumber(terms[0]!.day);
  const last = monthNumber(terms[12]!.day);
  const starts = Array.from({ length: last - first + 1 }, (_, i) => moonDay(first + i));
  const empty = (i: number) => !terms.some(({ day }) => day >= starts[i]! && day < starts[i + 1]!);
  // Only with 13 months there is a leap month: the first one without such a position of the sun.
  const leapAt = last - first === 13 ? starts.findIndex((_, i) => empty(i)) : -1;
  const months: ChineseMonth[] = starts.slice(0, -1).map((start, i) => ({
    month: ((10 + i - (leapAt >= 0 && i >= leapAt ? 1 : 0)) % 12) + 1,
    leap: i === leapAt,
    start,
    length: starts[i + 1]! - start,
  }));
  return { months, terms: terms.slice(0, -1) };
}

/** The Chinese year that begins in a gregorian year. */
export function chineseYear(year: number) {
  const before = solsticeYear(year);
  const after = solsticeYear(year + 1);
  const isFirst = ({ month, leap }: ChineseMonth) => month === 1 && !leap;
  const months = [
    ...before.months.slice(before.months.findIndex(isFirst)),
    ...after.months.slice(0, after.months.findIndex(isFirst)),
  ];
  const start = months[0]!.start;
  const last = months.at(-1)!;
  const end = last.start + last.length;
  return {
    start,
    end,
    months,
    terms: [...before.terms, ...after.terms].filter(({ day }) => day >= start && day < end),
    leap: months.find(({ leap }) => leap)?.month,
  };
}
