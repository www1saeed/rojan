import { describe, expect, it } from 'vitest';
import { allDayReminder, remindersBetween, type PersonalEvent } from '../src/index';
import { engine, event, series } from './helpers';

const due = (e: PersonalEvent, after: string, until: string, zone = 'Europe/Berlin') =>
  remindersBetween(engine, [e], Date.parse(after), Date.parse(until), zone).map(({ at }) =>
    new Date(at).toISOString().slice(0, 16),
  );
const time = { start: '10:00', end: '11:00', zone: 'Asia/Tehran' };

describe('reminders', () => {
  it('counts back from the start in the time zone of the event', () => {
    const e = event('2026-12-24', { time, reminders: [1440, 10, 0] });
    // 10:00 in Tehran is 06:30 UTC.
    expect(due(e, '2026-12-01T00:00Z', '2026-12-31T00:00Z')).toEqual([
      '2026-12-23T06:30',
      '2026-12-24T06:20',
      '2026-12-24T06:30',
    ]);
  });

  it('includes the end of the range and not its beginning, so that none is lost or doubled', () => {
    const e = event('2026-12-24', { time, reminders: [0] });
    expect(due(e, '2026-12-24T06:00Z', '2026-12-24T06:30Z')).toHaveLength(1);
    expect(due(e, '2026-12-24T06:30Z', '2026-12-24T07:00Z')).toHaveLength(0);
  });

  it('uses the time of the user for all-day events', () => {
    // On the day at 09:00, and on the day before at 18:30.
    const e = event('2026-12-24', { reminders: [-540, 330] });
    const range = ['2026-12-01T00:00Z', '2026-12-31T00:00Z'] as const;
    expect(due(e, ...range)).toEqual(['2026-12-23T17:30', '2026-12-24T08:00']);
    expect(due(e, ...range, 'Asia/Tehran')).toEqual(['2026-12-23T15:00', '2026-12-24T05:30']);
  });

  it('keeps the time of day when clocks change', () => {
    // Clocks in Berlin go forward on 28 March 2027.
    const e = series('gregorian', [2027, 3, 27], 'daily', { end: { count: 3 } });
    expect(due({ ...e, reminders: [-540] }, '2027-03-01T00:00Z', '2027-04-30T00:00Z')).toEqual([
      '2027-03-27T08:00',
      '2027-03-28T07:00',
      '2027-03-29T07:00',
    ]);
  });

  it('reminds of every occurrence but the removed ones, in the original calendar', () => {
    const e = series('solar-hijri', [1404, 1, 10], 'yearly', { removed: [1] });
    expect(
      due({ ...e, reminders: [-540] }, '2025-01-01T00:00Z', '2028-01-01T00:00Z', 'UTC'),
    ).toEqual(['2025-03-30T09:00', '2027-03-30T09:00']);
  });

  it.each([
    [-540, 0, '09:00'],
    [0, 0, '00:00'],
    [900, 1, '09:00'],
    [1440, 1, '00:00'],
    [-1439, 0, '23:59'],
  ])('reads %i minutes as %i days before at %s', (minutes, days, clock) => {
    expect(allDayReminder(minutes)).toEqual({ days, time: clock });
  });
});
