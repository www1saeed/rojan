/** How many verses each surah has, as in the editions that are common today (6236 in total). */
export const VERSES: readonly number[] = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135, 112,
  78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85, 54, 53, 89, 59, 37,
  35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13, 14, 11, 11, 18, 12, 12, 30, 52, 52,
  44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42, 29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8,
  8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6,
];
export const SURAHS: readonly number[] = VERSES.map((_, index) => index + 1);

/** Surah and verse, both from 1. */
export type Verse = readonly [surah: number, verse: number];
export interface Portion {
  readonly from: Verse;
  readonly to: Verse;
}

/** Where each of the thirty parts begins. */
const PARTS: readonly Verse[] = [
  [1, 1],
  [2, 142],
  [2, 253],
  [3, 93],
  [4, 24],
  [4, 148],
  [5, 82],
  [6, 111],
  [7, 88],
  [8, 41],
  [9, 93],
  [11, 6],
  [12, 53],
  [15, 1],
  [17, 1],
  [18, 75],
  [21, 1],
  [23, 1],
  [25, 21],
  [27, 56],
  [29, 46],
  [33, 31],
  [36, 28],
  [39, 32],
  [41, 47],
  [46, 1],
  [51, 31],
  [58, 1],
  [67, 1],
  [78, 1],
];

export const START: Verse = [1, 1];
export const lastOf = (surah: number): Verse => [surah, VERSES[surah - 1]!];
export const compare = (a: Verse, b: Verse): number => a[0] - b[0] || a[1] - b[1];

/** The verse that follows; after the last one, the first one. */
export const after = ([surah, verse]: Verse): Verse =>
  verse < VERSES[surah - 1]! ? [surah, verse + 1] : [(surah % VERSES.length) + 1, 1];
const before = ([surah, verse]: Verse): Verse =>
  verse > 1 ? [surah, verse - 1] : lastOf(surah - 1);

export function isVerse(value: unknown): value is Verse {
  if (!Array.isArray(value) || value.length !== 2) return false;
  const [surah, verse] = value as unknown[];
  return (
    Number.isInteger(surah) &&
    Number.isInteger(verse) &&
    (surah as number) >= 1 &&
    (surah as number) <= VERSES.length &&
    (verse as number) >= 1 &&
    (verse as number) <= VERSES[(surah as number) - 1]!
  );
}

/** Which of the thirty parts it is, if it is exactly one. */
export function partOf({ from, to }: Portion): number | undefined {
  const index = PARTS.findIndex((start) => compare(start, from) === 0);
  const next = PARTS[index + 1];
  const end = next ? before(next) : lastOf(VERSES.length);
  return index >= 0 && compare(end, to) === 0 ? index + 1 : undefined;
}

/** From a verse to the end of the Quran, in whole parts; with few days, several on one day. */
export function spread(from: Verse, days: number): Portion[] {
  const starts = [from, ...PARTS.filter((start) => compare(start, from) > 0)];
  const count = Math.min(days, starts.length);
  const first = (index: number) => starts[Math.floor((index * starts.length) / count)];
  return Array.from({ length: count }, (_, index) => {
    const next = first(index + 1);
    return { from: first(index)!, to: next ? before(next) : lastOf(VERSES.length) };
  });
}
