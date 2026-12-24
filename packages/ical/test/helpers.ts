import { createCalendarEngine, type CalendarKind } from '@rojan/calendar-core';
import { dayToIso, type PersonalEvent, type Recurrence } from '@rojan/event-engine';
import { writeCalendar } from '../src/index';

export const engine = createCalendarEngine();
export const day = (calendar: CalendarKind, year: number, month: number, d: number) =>
  engine.toDayNumber({ calendar, year, month, day: d });
export const NOW = Date.parse('2026-12-24T12:00:00Z');
export const today = day('gregorian', 2026, 12, 24);

export const event = (startDate: string, more: Partial<PersonalEvent> = {}): PersonalEvent => ({
  id: 'e1',
  title: 'Test',
  startDate,
  endDate: startDate,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
  ...more,
});

export function series(
  calendar: CalendarKind,
  [year, month, d]: [number, number, number],
  frequency: Recurrence['frequency'],
  rule: Partial<Recurrence> = {},
  more: Partial<PersonalEvent> = {},
): PersonalEvent {
  return event(dayToIso(engine, day(calendar, year, month, d)), {
    recurrence: {
      frequency,
      interval: 1,
      calendar,
      anchor: { year, month, day: d },
      missingDay: 'last-valid-day',
      removed: [],
      ...rule,
    },
    ...more,
  });
}

export const write = (
  events: PersonalEvent[],
  categories: Parameters<typeof writeCalendar>[1]['categories'] = [],
) =>
  writeCalendar(
    engine,
    { events, categories },
    { now: NOW, today, productId: '-//Test//Rojan//EN' },
  );
