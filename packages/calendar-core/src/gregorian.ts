import type { CivilDate, DayNumber } from './types';

export const isGregorianLeapYear = (year: number): boolean =>
  (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

export function gregorianMonthLength(year: number, month: number): number {
  if (month === 2) return isGregorianLeapYear(year) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

export function gregorianToDayNumber({ year, month, day }: CivilDate): DayNumber {
  // Count years from March, so that the leap day is the last day of the counted year.
  const shift = month <= 2 ? 1 : 0;
  const y = year + 4800 - shift;
  const m = month + 12 * shift - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

export function dayNumberToGregorian(dayNumber: DayNumber): CivilDate {
  const a = dayNumber + 32044;
  const century = Math.floor((4 * a + 3) / 146097);
  const b = a - Math.floor((146097 * century) / 4);
  const yearOfCentury = Math.floor((4 * b + 3) / 1461);
  const c = b - Math.floor((1461 * yearOfCentury) / 4);
  const m = Math.floor((5 * c + 2) / 153);
  const shift = Math.floor(m / 10);
  return {
    year: 100 * century + yearOfCentury - 4800 + shift,
    month: m + 3 - 12 * shift,
    day: c - Math.floor((153 * m + 2) / 5) + 1,
  };
}
