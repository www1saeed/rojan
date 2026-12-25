import type { CalendarDate, DayNumber } from '@rojan/calendar-core';

/** 11 August 3114 BCE (Gregorian): the correlation of Goodman, Martínez and Thompson. */
export const START = 584_283;
/** Last day with less than 20 bak'tun. */
export const END = START + 20 * 144_000 - 1;
/** After this many days, the same names of the day and of the year come together again. */
export const ROUND = 18_980;

/** Names in Yucatec Maya, in the spelling that is usual today. */
export const DAYS = [
  'Imix',
  "Ik'",
  "Ak'bal",
  "K'an",
  'Chikchan',
  'Kimi',
  "Manik'",
  'Lamat',
  'Muluk',
  'Ok',
  'Chuwen',
  "Eb'",
  "B'en",
  'Ix',
  'Men',
  "Kib'",
  "Kab'an",
  "Etz'nab'",
  'Kawak',
  'Ajaw',
] as const;
export const MONTHS = [
  'Pop',
  "Wo'",
  'Sip',
  "Sotz'",
  'Sek',
  'Xul',
  "Yaxk'in",
  'Mol',
  "Ch'en",
  'Yax',
  "Sak'",
  'Keh',
  'Mak',
  "K'ank'in",
  'Muwan',
  'Pax',
  "K'ayab",
  "Kumk'u",
  'Wayeb',
] as const;
/** The units of the Long Count and their days. */
export const UNITS = [
  ["bak'tun", 144_000],
  ["k'atun", 7200],
  ['tun', 360],
  ['winal', 20],
  ["k'in", 1],
] as const;

export interface MayaDate {
  /** From bak'tun to k'in. */
  readonly count: readonly number[];
  /** Tzolk'in: a number from 1 to 13 and one of 20 names. */
  readonly number: number;
  readonly name: number;
  /** Haab: a day from 0 on and one of 19 months. */
  readonly day: number;
  readonly month: number;
}

export function mayaDate(day: DayNumber): MayaDate {
  const passed = day - START;
  let rest = passed;
  const count = UNITS.map(([, size]) => {
    const value = Math.floor(rest / size);
    rest -= value * size;
    return value;
  });
  // The first bak'tun was written as 13, not as 0.
  if (count[0] === 0) count[0] = 13;
  // The count begins with the day 4 Ajaw 8 Kumk'u.
  const haab = (passed + 348) % 365;
  return {
    count,
    number: ((passed + 3) % 13) + 1,
    name: (passed + 19) % 20,
    day: haab % 20,
    month: Math.floor(haab / 20),
  };
}

/** The Gregorian calendar, extended to the time before it. The year 0 is 1 BCE. */
export function gregorianDate(day: DayNumber): CalendarDate {
  const a = day + 32_044;
  const b = Math.floor((4 * a + 3) / 146_097);
  const c = a - Math.floor((146_097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  return {
    calendar: 'gregorian',
    year: 100 * b + d - 4800 + Math.floor(m / 10),
    month: m + 3 - 12 * Math.floor(m / 10),
    day: e - Math.floor((153 * m + 2) / 5) + 1,
  };
}
