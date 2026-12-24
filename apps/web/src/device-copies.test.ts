import type { PersonalEvent } from '@rojan/event-engine';
import { describe, expect, it } from 'vitest';
import { copyUpdate } from './device-copies';

const event = (id: string): PersonalEvent => ({
  id,
  title: id,
  startDate: '2026-12-24',
  endDate: '2026-12-24',
  createdAt: '2026-12-24T00:00:00.000Z',
  updatedAt: '2026-12-24T00:00:00.000Z',
});
const copies = [{ link: 'a', calendarId: '3', calendar: 'Work' }];
const before = [event('a'), event('b')];

describe('copies on the phone', () => {
  it('follow only changes of events that have one', () => {
    expect(copyUpdate({ events: { put: [event('b')] } }, copies, before)).toBeUndefined();
    expect(copyUpdate({ events: { put: [event('a')] } }, copies, before)?.write).toEqual([
      { event: event('a'), calendarId: '3' },
    ]);
    expect(copyUpdate({ events: { remove: ['a', 'b'] } }, copies, before)?.remove).toEqual(copies);
    expect(copyUpdate({}, copies, before)).toBeUndefined();
  });

  it('get an occurrence that is edited on its own, but no imported events', () => {
    const series = (removed: number[]): PersonalEvent => ({
      ...event('a'),
      recurrence: {
        frequency: 'weekly',
        interval: 1,
        calendar: 'gregorian',
        anchor: { year: 2026, month: 12, day: 24 },
        missingDay: 'skip',
        removed,
      },
    });
    const edited = { events: { put: [series([1]), event('new')] } };
    expect(copyUpdate(edited, copies, [series([])])?.write.map((w) => w.event.id)).toEqual([
      'a',
      'new',
    ]);
    expect(copyUpdate(edited, copies, [series([1])])?.write.map((w) => w.event.id)).toEqual(['a']);
    const ids = (...put: string[]) =>
      copyUpdate({ events: { put: put.map(event) } }, copies, before)?.write.map(
        (item) => item.event.id,
      );
    expect(ids('a', 'new')).toEqual(['a']);
    expect(ids('a', 'new', 'other')).toEqual(['a']);
  });
});
