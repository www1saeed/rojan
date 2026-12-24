import { createCalendarEngine, type CalendarKind } from '@rojan/calendar-core';
import type { PersonalEvent, Recurrence } from '../src/index';
import { dayToIso } from '../src/index';

export const engine = createCalendarEngine();
export const day = (calendar: CalendarKind, year: number, month: number, d: number) =>
  engine.toDayNumber({ calendar, year, month, day: d });

export function event(startDate: string, more: Partial<PersonalEvent> = {}): PersonalEvent {
  return {
    id: 'e1',
    title: 'Test',
    startDate,
    endDate: startDate,
    createdAt: '2026-12-24T00:00:00.000Z',
    updatedAt: '2026-12-24T00:00:00.000Z',
    ...more,
  };
}

export function series(
  calendar: CalendarKind,
  [year, month, d]: [number, number, number],
  frequency: Recurrence['frequency'],
  more: Partial<Recurrence> = {},
): PersonalEvent {
  return event(dayToIso(engine, day(calendar, year, month, d)), {
    recurrence: {
      frequency,
      interval: 1,
      calendar,
      anchor: { year, month, day: d },
      missingDay: 'last-valid-day',
      removed: [],
      ...more,
    },
  });
}
