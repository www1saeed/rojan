import type { DayNumber } from '@rojan/calendar-core';

/** Friday, 16 July 622 (Julian). Astronomers begin on the evening before, so on Thursday, 15 July. */
const EPOCH = 1_948_440;
/** The 11 years of 30 that have a day more, in the two ways that Encyclopaedia Iranica names. */
export const SCHEMES = {
  khwarizmi: [2, 5, 7, 10, 13, 16, 18, 21, 24, 26, 29],
  other: [3, 6, 8, 11, 13, 16, 19, 21, 24, 27, 30],
} as const;
export type Scheme = keyof typeof SCHEMES;

/** Position in the cycle of 30 years, from 1 to 30. */
export const cyclePlace = (year: number) => ((year - 1) % 30) + 1;
export const isLong = (year: number, scheme: Scheme) =>
  (SCHEMES[scheme] as readonly number[]).includes(cyclePlace(year));

/** First day of a year in the calculated calendar of the astronomers. */
export function calculatedYear(year: number, scheme: Scheme): DayNumber {
  const cycles = Math.floor((year - 1) / 30);
  const place = cyclePlace(year);
  const extra = SCHEMES[scheme].filter((item) => item < place).length;
  return EPOCH + cycles * 10_631 + (place - 1) * 354 + extra;
}
