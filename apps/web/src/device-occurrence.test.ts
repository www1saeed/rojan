import { isoToDay } from '@rojan/event-engine';
import { describe, expect, it } from 'vitest';
import { engine } from './calendar';
import { toOccurrence } from './device-occurrence';

const read = (begin: string, end: string, allDay = false, zone = 'Europe/Berlin') => {
  const { event, firstDay, lastDay, time } = toOccurrence(
    {
      eventId: '7',
      begin: Date.parse(begin),
      end: Date.parse(end),
      allDay,
      title: '',
      location: '',
      color: '#336699',
      link: '',
    },
    zone,
    'No title',
  );
  expect(firstDay).toBe(isoToDay(engine, event.startDate));
  expect(lastDay).toBe(isoToDay(engine, event.endDate));
  expect(event.title).toBe('No title');
  return [event.startDate, event.endDate, time?.start, time?.end];
};

describe('events of the device', () => {
  it('keeps all-day events on their days in every zone', () => {
    for (const zone of ['Europe/Berlin', 'America/Los_Angeles', 'Pacific/Auckland']) {
      expect(read('2026-12-24T00:00Z', '2026-12-25T00:00Z', true, zone)).toEqual([
        '2026-12-24',
        '2026-12-24',
        undefined,
        undefined,
      ]);
    }
    expect(read('2026-12-24T00:00Z', '2026-12-27T00:00Z', true)[1]).toBe('2026-12-26');
    // Some apps write no end.
    expect(read('2026-12-24T00:00Z', '2026-12-24T00:00Z', true)[1]).toBe('2026-12-24');
  });

  it('shows times in the zone of the viewer', () => {
    const times = ['2026-12-24T22:00Z', '2026-12-24T23:00Z'] as const;
    expect(read(...times)).toEqual(['2026-12-24', '2026-12-24', '23:00', '00:00']);
    expect(read(...times, false, 'Asia/Tehran')).toEqual([
      '2026-12-25',
      '2026-12-25',
      '01:30',
      '02:30',
    ]);
  });
});
