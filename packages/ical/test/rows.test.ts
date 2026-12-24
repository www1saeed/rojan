import { describe, expect, it } from 'vitest';
import { calendarRows } from '../src/index';
import { engine, event, series, today } from './helpers';

const rows = (e: Parameters<typeof calendarRows>[1]) => calendarRows(engine, e, today);
const at = (text: string) => Date.parse(text);

describe('rows for the calendar of Android', () => {
  it('ends an all-day event at midnight after its last day, in UTC', () => {
    const [row] = rows(event('2026-12-24', { endDate: '2026-12-25' }));
    expect(row).toMatchObject({
      allDay: true,
      zone: 'UTC',
      start: at('2026-12-24T00:00Z'),
      end: at('2026-12-26T00:00Z'),
    });
    expect(row).not.toHaveProperty('rule');
  });

  it('writes a timed event as instants with its zone', () => {
    const time = { start: '23:30', end: '00:15', zone: 'Asia/Tehran' };
    const [row] = rows(event('2026-12-24', { endDate: '2026-12-25', time }));
    expect(row).toMatchObject({
      allDay: false,
      zone: 'Asia/Tehran',
      start: at('2026-12-24T20:00Z'),
      end: at('2026-12-24T20:45Z'),
    });
  });

  it('gives a series a rule, a length and removed occurrences instead of an end', () => {
    const time = { start: '09:30', end: '10:15', zone: 'Europe/Berlin' };
    const weekly = series('gregorian', [2026, 12, 24], 'weekly', { removed: [1] }, { time });
    const [row, ...more] = rows(weekly);
    expect(more).toEqual([]);
    expect(row).toMatchObject({ duration: 'P2700S', removed: '20261231T083000Z' });
    expect(row?.rule).toMatch(/^FREQ=WEEKLY/);
    expect(row).not.toHaveProperty('end');
  });

  it('takes the length from the clock when daylight saving time changes in the first night', () => {
    const time = { start: '22:00', end: '06:00', zone: 'Europe/Berlin' };
    for (const [month, d] of [
      [10, 24],
      [3, 28],
    ] as const) {
      const endDate = `2026-${String(month).padStart(2, '0')}-${d + 1}`;
      const shift = series('gregorian', [2026, month, d], 'weekly', {}, { time, endDate });
      expect(rows(shift)[0]?.duration).toBe('P28800S');
    }
  });

  it('writes a Persian birthday year by year', () => {
    const birthday = series('solar-hijri', [1405, 10, 3], 'yearly');
    const starts = rows(birthday).map(({ start }) => new Date(start).toISOString().slice(0, 10));
    expect(starts.length).toBeGreaterThanOrEqual(5);
    expect(starts.slice(0, 3)).toEqual(['2026-12-24', '2027-12-24', '2028-12-23']);
  });
});
