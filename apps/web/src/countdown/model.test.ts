import type { PersonalEvent } from '@rojan/event-engine';
import { describe, expect, it } from 'vitest';
import { engine } from '../calendar';
import { countdownsOf, withCountdown } from './model';

const today = engine.toDayNumber({ calendar: 'gregorian', year: 2026, month: 12, day: 26 });
const event = (id: string, startDate: string, more: Partial<PersonalEvent> = {}) =>
  ({
    id,
    title: id,
    startDate,
    endDate: startDate,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...more,
  }) satisfies PersonalEvent;
const days = (...events: PersonalEvent[]) =>
  countdownsOf(events, ['a', 'b', 'c'], today, 'Asia/Tehran').map((found) => [
    found.occurrence.event.id,
    found.days,
  ]);

describe('countdowns', () => {
  it('lists the chosen events that are not over, the next one first', () => {
    expect(
      days(
        event('a', '2027-02-06'),
        event('b', '2026-12-25', { endDate: '2026-12-27' }),
        event('c', '2026-12-25'),
        event('d', '2026-12-30'),
      ),
    ).toEqual([
      ['b', -1],
      ['a', 42],
    ]);
  });

  it('counts to the next occurrence of a series, even after years', () => {
    const recurrence = {
      frequency: 'yearly',
      interval: 1,
      calendar: 'gregorian',
      anchor: { year: 2024, month: 2, day: 29 },
      missingDay: 'skip',
      removed: [],
    } as const;
    const leap = event('a', '2024-02-29', { recurrence });
    expect(days(leap)).toEqual([['a', 430]]);
    expect(days(event('b', '2060-01-01'))[0]?.[1]).toBeGreaterThan(12_000);
  });

  it('adds and removes without changing anything else', () => {
    const chosen = ['a'];
    expect(withCountdown(chosen, 'a', true)).toBe(chosen);
    expect(withCountdown(chosen, 'b', true)).toEqual(['a', 'b']);
    expect(withCountdown(chosen, 'a', false)).toEqual([]);
  });
});
