import type { DayNumber } from '@rojan/calendar-core';
import type { ImageId } from '../images';

/** 16 June 632 in the Julian calendar, the first day of the era of Yazdegerd III. */
const YAZDEGERD = 1_952_063;

export const ANIMALS = [
  'mouse',
  'ox',
  'tiger',
  'hare',
  'dragon',
  'snake',
  'horse',
  'sheep',
  'monkey',
  'rooster',
  'dog',
  'pig',
] as const;
export type Animal = (typeof ANIMALS)[number];

/** The animal of a solar hijri year: with 6 added and divided by 12, a remainder of 1 is the mouse. */
export const animalOf = (year: number): Animal => ANIMALS[(year + 5) % 12]!;

/** A year of the calendar of today, as others have counted or would count it at its Nowruz. */
export const eras = (year: number, nowruz: DayNumber) => ({
  gregorian: year + 621,
  // Every year has 365 days, so this count gains a year in 1461.
  yazdegerdi: Math.floor((nowruz - YAZDEGERD) / 365) + 1,
  /** Day of that year; the first is its own Nowruz. */
  yazdegerdiDay: ((nowruz - YAZDEGERD) % 365) + 1,
  jalali: year - 457,
  shahanshahi: year + 1180,
  animal: animalOf(year),
});

/** Gregorian years, negative before the common era. Without a picture, a number is shown. */
export const STATIONS = [
  { id: 'achaemenid', year: -520, image: 'persepolis' },
  { id: 'nisa', year: -100 },
  { id: 'yazdegerd', year: 632 },
  { id: 'mutadid', year: 895 },
  { id: 'jalali', year: 1079, image: 'malikshah' },
  { id: 'maragha', year: 1259, image: 'tusi' },
  { id: 'zodiac', year: 1911, image: 'majles' },
  { id: 'afghanistan', year: 1922 },
  { id: 'law', year: 1925 },
  { id: 'shahanshahi', year: 1976 },
] as const satisfies readonly { id: string; year: number; image?: ImageId }[];
export const FROM = -600;
export const TO = 2050;
/** Place on the line of time, from 0 to 1. */
export const placeOf = (year: number): number => (year - FROM) / (TO - FROM);
