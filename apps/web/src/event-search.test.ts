import type { PersonalEvent } from '@rojan/event-engine';
import { describe, expect, it } from 'vitest';
import { engine } from './calendar';
import { searchEvents } from './event-search';

const today = engine.toDayNumber({ calendar: 'gregorian', year: 2026, month: 12, day: 24 });
const event = (id: string, date: string, part: Partial<PersonalEvent> = {}): PersonalEvent => ({
  id,
  title: id,
  startDate: date,
  endDate: date,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  ...part,
});
const yearly = (year: number, interval: number, end?: { count: number }) =>
  ({
    recurrence: {
      frequency: 'yearly',
      interval,
      calendar: 'gregorian',
      anchor: { year, month: 5, day: 1 },
      missingDay: 'last-valid-day',
      removed: [],
      ...(end ? { end } : {}),
    },
  }) as const;
const find = (events: PersonalEvent[], query: string) => {
  const { coming, past } = searchEvents(
    events,
    (id) => (id === 'w' ? 'Arbeit' : undefined),
    query,
    today,
    'Europe/Berlin',
  );
  const dates = (list: typeof coming) =>
    list.map(({ event, firstDay }) => {
      const { year, month, day } = engine.fromDayNumber(firstDay, 'gregorian');
      return `${event.id} ${year}-${month}-${day}`;
    });
  return { coming: dates(coming), past: dates(past) };
};

describe('event search', () => {
  it('looks at title, place, notes and category', () => {
    const events = [
      event('Zahnarzt', '2026-12-30'),
      event('b', '2026-12-29', { location: 'Praxis Dr. Zahn' }),
      event('c', '2026-12-28', { description: 'Zähne putzen' }),
      event('d', '2026-12-27', { categoryId: 'w' }),
    ];
    expect(find(events, 'zahn').coming).toEqual([
      'c 2026-12-28',
      'b 2026-12-29',
      'Zahnarzt 2026-12-30',
    ]);
    expect(find(events, 'arbeit').coming).toEqual(['d 2026-12-27']);
  });

  it('shows the next occurrence, or the last one of what is over', () => {
    const events = [
      event('old', '2020-02-03'),
      event('older', '2019-02-03'),
      event('today', '2026-12-24'),
      event('rare', '2001-05-01', yearly(2001, 50)),
      event('ended', '2001-05-01', yearly(2001, 1, { count: 3 })),
    ];
    expect(find(events, '')).toEqual({
      coming: ['today 2026-12-24', 'rare 2051-5-1'],
      past: ['old 2020-2-3', 'older 2019-2-3', 'ended 2003-5-1'],
    });
  });

  it('finds numbers in any digits', () => {
    expect(find([event('کلاس ۱۲', '2026-12-30')], '12').coming).toHaveLength(1);
    expect(find([event('Room 12', '2026-12-30')], '۱۲').coming).toHaveLength(1);
  });
});
