import type { PersonalOccurrence } from '@rojan/event-engine';
import { describe, expect, it } from 'vitest';
import { eventCalendar } from '../calendar';
import { engine } from '../calendar';
import { CARD_OF, cardFor } from './occasion-cards';

describe('cards for occasions', () => {
  it('belong to occasions that the calendar knows', () => {
    const first = engine.toDayNumber({ calendar: 'gregorian', year: 2025, month: 4, day: 1 });
    // More than one year, because lunar occasions move.
    const known = new Set(eventCalendar.between(first, first + 720).map(({ event }) => event.id));
    expect(Object.keys(CARD_OF).filter((id) => !known.has(id))).toEqual([]);
  });

  it('take the name and the years from a birthday', () => {
    const occurrence = (person: object | undefined, step: number) =>
      ({ event: { title: 'Sara', person }, step }) as unknown as PersonalOccurrence;
    const birthday = { kind: 'birthday', yearKnown: true };
    expect(cardFor(occurrence(birthday, 30))).toEqual({
      occasion: 'birthday',
      name: 'Sara',
      years: 30,
    });
    expect(cardFor(occurrence(birthday, 0))).toEqual({ occasion: 'birthday', name: 'Sara' });
    expect(cardFor(occurrence({ kind: 'anniversary', yearKnown: false }, 5))).toEqual({
      occasion: 'anniversary',
      name: 'Sara',
    });
    expect(cardFor(occurrence(undefined, 5))).toBeUndefined();
  });
});
