import type { Locale } from '@rojan/localization';
import { to } from '../pages/addresses';
import { OCCASIONS, type Occasion } from './motifs';

/** What another view knows about the card already. */
export interface CardStart {
  readonly occasion: Occasion;
  readonly name?: string;
  readonly years?: number;
}

const KEY = 'rojan-card';

/** Opens the cards. The name goes through the storage of this tab, because an address can be seen. */
export function openCards(start: CardStart, locale: Locale): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(start));
  } catch {
    // Without storage, the card begins empty.
  }
  location.assign(to('cards', locale));
}

export function readStart(): CardStart | undefined {
  try {
    const stored = sessionStorage.getItem(KEY);
    const start = stored ? (JSON.parse(stored) as CardStart) : undefined;
    return start && OCCASIONS.includes(start.occasion) ? start : undefined;
  } catch {
    return undefined;
  }
}

/** A later visit begins with a new card. */
export function forgetStart(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Then there was none.
  }
}
