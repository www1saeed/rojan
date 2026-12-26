import type { PersonalOccurrence } from '@rojan/event-engine';
import type { CardStart } from './handover';
import type { Occasion } from './motif';

/**
 * The occasions of the calendar on which people send cards. Days of mourning and serious days of
 * remembrance have none.
 */
export const CARD_OF: Readonly<Record<string, Occasion>> = {
  'ir-nowruz-1': 'nowruz',
  'ir-mehregan': 'mehregan',
  'ir-yalda-night': 'yalda',
  'ir-eid-al-fitr': 'fitr',
  'ir-eid-al-adha': 'adha',
  'ir-eid-al-ghadir': 'ghadir',
  'ir-prophet-birthday': 'mawlid',
  'ir-birth-of-the-prophet-muhammad-sunni-tradition': 'mawlid',
  'ir-mid-shaban': 'mahdi',
  'ir-womens-day-and-mothers-day': 'mother',
  'intl-mothers-day-international': 'mother',
  'christian-christmas-eve': 'christmas',
  'christian-christmas': 'christmas',
  'christian-orthodox-christmas': 'christmas',
  'christian-easter-sunday': 'easter',
  'christian-orthodox-easter': 'easter',
};

/** The card for a birthday or an anniversary, with the name and the years. */
export function cardFor({ event, step }: PersonalOccurrence): CardStart | undefined {
  if (!event.person) return undefined;
  const { kind, yearKnown } = event.person;
  // Step 0 is the day of the birth itself.
  return { occasion: kind, name: event.title, ...(yearKnown && step > 0 ? { years: step } : {}) };
}
