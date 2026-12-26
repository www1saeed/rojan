import type { DayNumber } from '@rojan/calendar-core';
import type { PersonalEvent } from '@rojan/event-engine';
import { entriesOf } from '../people/model';
import type { Design } from './design/model';
import type { Occasion } from './motif';

/** Somebody who gets a card of their own. */
export interface Recipient {
  readonly name: string;
  /** How many years it will be the next time, if that is known. */
  readonly years?: number;
}

/** Every card is drawn on the device, and nobody shares more of them one by one. */
export const MOST = 60;

/** The people of the birthday list who fit the card: for an anniversary, those with one. */
export function recipientsOf(
  events: readonly PersonalEvent[],
  today: DayNumber,
  occasion: Occasion,
): readonly (Recipient & { readonly group: string | undefined })[] {
  const kind = occasion === 'anniversary' ? 'anniversary' : 'birthday';
  return entriesOf(events, today)
    .filter(({ event }) => event.person!.kind === kind)
    .map(({ event, group, next }) => ({
      name: event.title.trim(),
      group,
      ...(event.person!.yearKnown && next && next.step > 0 ? { years: next.step } : {}),
    }));
}

/** One name in each line. The same name twice gets one card. */
export function recipientsFrom(text: string, known: readonly Recipient[]): readonly Recipient[] {
  const names = [...new Set(text.split('\n').map((name) => name.trim()))].filter(Boolean);
  return names.slice(0, MOST).map((name) => {
    const same = known.filter((somebody) => somebody.name === name);
    // Of two people with the same name, nobody knows whose age is meant.
    return same.length === 1 ? same[0]! : { name };
  });
}

/** Adds names to the text, without those that are there. */
export function withNames(text: string, names: readonly string[]): string {
  const there = new Set(text.split('\n').map((name) => name.trim()));
  const missing = [...new Set(names)].filter((name) => !there.has(name));
  return [text.trimEnd(), ...missing].filter(Boolean).join('\n');
}

/**
 * The line with the years for one person. The age of somebody else would be wrong, so a line with a
 * number is left out if the years are not known.
 */
export function detailFor(
  detail: string,
  occasion: Occasion,
  { years }: Recipient,
  written: (years: number) => string,
): string {
  if (occasion !== 'birthday' && occasion !== 'anniversary') return detail;
  if (!/\p{Nd}/u.test(detail)) return detail;
  return years === undefined ? '' : written(years);
}

/** The same card with another name. */
export const forRecipient = (design: Design, name: string, detail: (text: string) => string) => ({
  ...design,
  parts: design.parts
    .map((part) =>
      part.kind !== 'text'
        ? part
        : part.role === 'name'
          ? { ...part, text: name }
          : part.role === 'detail'
            ? { ...part, text: detail(part.text) }
            : part,
    )
    .filter((part) => part.kind !== 'text' || part.text !== ''),
});
export const hasName = ({ parts }: Design): boolean =>
  parts.some((part) => part.kind === 'text' && part.role === 'name');

/** Names of files keep their letters, whatever the writing is. */
export const fileNameOf = (occasion: Occasion, name: string): string =>
  `rojan-${occasion}-${name.replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || 'card'}.png`;
