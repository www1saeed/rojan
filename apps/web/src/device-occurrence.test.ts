import { dayToIso, isoToDay } from '@rojan/event-engine';
import { describe, expect, it } from 'vitest';
import { engine, LAST_DAY } from './calendar';
import { isSupported, toOccurrence, withoutCopies } from './device-occurrence';
import type { DeviceEvent } from './platform/types';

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

  it('cuts off what lies beyond the supported years', () => {
    const last = dayToIso(engine, LAST_DAY);
    for (const zone of ['America/Los_Angeles', 'Pacific/Auckland']) {
      for (const allDay of [true, false]) {
        expect(read('2026-12-24T00:00Z', '9999-12-31T00:00Z', allDay, zone)[1]).toBe(last);
        read('0001-01-01T00:00Z', '2026-12-24T00:00Z', allDay, zone);
      }
    }
    const far = { begin: Date.parse('3000-01-01'), end: Date.parse('9999-12-31') };
    expect(isSupported(far as DeviceEvent)).toBe(false);
  });

  it('leaves out copies, with or without their mark', () => {
    const at = (title: string, link = '', hour = 9) =>
      toOccurrence(
        {
          eventId: '7',
          begin: Date.parse('2026-12-24T00:00Z') + hour * 3_600_000,
          end: Date.parse('2026-12-24T12:00Z'),
          allDay: false,
          title,
          location: '',
          color: '#336699',
          link,
        },
        'UTC',
        'No title',
      );
    const own = [at('Dentist')];
    const others = [at('Dentist'), at('Dentist', '', 10), at('Moved', 'a'), at('Old', 'gone')];
    expect(withoutCopies(own, others, new Set(['a']))).toEqual([others[1], others[3]]);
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
