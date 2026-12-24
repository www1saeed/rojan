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
    expect(copyUpdate({ events: { remove: ['a', 'b'] } }, copies, before)?.remove).toEqual(['a']);
    expect(copyUpdate({}, copies, before)).toBeUndefined();
  });

  it('get an occurrence that is edited on its own, but no imported events', () => {
    const ids = (...put: string[]) =>
      copyUpdate({ events: { put: put.map(event) } }, copies, before)?.write.map(
        (item) => item.event.id,
      );
    expect(ids('a', 'new')).toEqual(['a', 'new']);
    expect(ids('a', 'new', 'other')).toEqual(['a']);
  });
});
