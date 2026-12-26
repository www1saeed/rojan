import type { CalendarEvent } from '@rojan/calendar-data';
import type { OccasionGroup } from './settings';

const ZERO_WIDTH_NON_JOINER = /\u200c/g;

/** Ignores case, accents, Arabic variants of Persian letters, vowel signs and the kind of digits. */
export const fold = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('ي', 'ی')
    .replaceAll('ى', 'ی')
    .replaceAll('ك', 'ک')
    .replaceAll('ß', 'ss')
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x6f0))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
    .toLowerCase();

/** Every word has to occur, in any order. An empty query matches everything. */
export function textFilter(query: string): (text: string) => boolean {
  const words = fold(query).replace(ZERO_WIDTH_NON_JOINER, '').split(/\s+/).filter(Boolean);
  return (searched) => {
    // Compound words are written with a space, a zero-width non-joiner or nothing in between.
    const text = fold(searched);
    const variants = [' ', ''].map((joint) => text.replace(ZERO_WIDTH_NON_JOINER, joint));
    return words.every((word) => variants.some((variant) => variant.includes(word)));
  };
}

/** Finds occasions by their title in any language. */
export function occasionFilter(query: string): (event: CalendarEvent) => boolean {
  const matches = textFilter(query);
  return ({ title }) => matches(Object.values(title).join('\n'));
}

/**
 * Whether an occasion belongs to one of the groups. Unlike in the settings, a holiday also counts for
 * its category: someone who asks for religious days expects Ashura among them.
 */
export const inGroups =
  (groups: readonly OccasionGroup[]) =>
  ({ isHoliday, category }: CalendarEvent): boolean =>
    groups.includes(category) || (isHoliday && groups.includes('holiday'));
