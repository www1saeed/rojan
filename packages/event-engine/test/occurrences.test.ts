import { createCalendarEngine, type CalendarKind } from '@rojan/calendar-core';
import { describe, expect, it } from 'vitest';
import { firstDayOf, occurrencesBetween, type PersonalEvent } from '../src/index';
import { day, engine, event, series } from './helpers';

const dates = (e: PersonalEvent, calendar: CalendarKind, from: number, to: number) =>
  occurrencesBetween(engine, [e], from, to, 'UTC').map(({ firstDay }) => {
    const d = engine.fromDayNumber(firstDay, calendar);
    return `${d.year}/${d.month}/${d.day}`;
  });
const years = (calendar: CalendarKind, first: number, last: number) =>
  [day(calendar, first, 1, 1), day(calendar, last + 1, 1, 1) - 1] as const;

describe('recurrence in the original calendar', () => {
  it('keeps 10 Farvardin on 10 Farvardin', () => {
    const e = series('solar-hijri', [1403, 1, 10], 'yearly');
    const range = years('solar-hijri', 1403, 1406);
    expect(dates(e, 'solar-hijri', ...range)).toEqual([
      '1403/1/10',
      '1404/1/10',
      '1405/1/10',
      '1406/1/10',
    ]);
    expect(dates(e, 'gregorian', ...range)).toEqual([
      '2024/3/29',
      '2025/3/30',
      '2026/3/30',
      '2027/3/30',
    ]);
  });

  it.each([
    [
      'last-valid-day',
      ['1403/12/30', '1404/12/29', '1405/12/29', '1406/12/29', '1407/12/29', '1408/12/30'],
    ],
    [
      'next-valid-day',
      ['1403/12/30', '1405/1/1', '1406/1/1', '1407/1/1', '1408/1/1', '1408/12/30'],
    ],
    ['skip', ['1403/12/30', '1408/12/30']],
  ] as const)('30 Esfand with %s', (missingDay, expected) => {
    const e = series('solar-hijri', [1403, 12, 30], 'yearly', { missingDay });
    expect(dates(e, 'solar-hijri', ...years('solar-hijri', 1403, 1408))).toEqual(expected);
  });

  it.each([
    ['last-valid-day', ['2024/2/29', '2025/2/28', '2026/2/28', '2027/2/28', '2028/2/29']],
    ['next-valid-day', ['2024/2/29', '2025/3/1', '2026/3/1', '2027/3/1', '2028/2/29']],
    ['skip', ['2024/2/29', '2028/2/29']],
  ] as const)('29 February with %s', (missingDay, expected) => {
    const e = series('gregorian', [2024, 2, 29], 'yearly', { missingDay });
    expect(dates(e, 'gregorian', ...years('gregorian', 2024, 2028))).toEqual(expected);
  });

  it('finds the same weekday in every solar month', () => {
    const range = years('solar-hijri', 1405, 1405);
    // 1 Farvardin 1405 is a Saturday.
    const first = series('solar-hijri', [1405, 1, 1], 'monthly', {
      position: { nth: 1, weekday: 6 },
    });
    expect(dates(first, 'solar-hijri', ...range).slice(0, 4)).toEqual([
      '1405/1/1',
      '1405/2/5',
      '1405/3/2',
      '1405/4/6',
    ]);
    const last = series('solar-hijri', [1405, 1, 28], 'monthly', {
      position: { nth: -1, weekday: 5 },
    });
    const found = dates(last, 'solar-hijri', ...range);
    expect(found).toHaveLength(12);
    for (const date of found) {
      const [y, m, d] = date.split('/').map(Number) as [number, number, number];
      expect(engine.weekday(day('solar-hijri', y, m, d))).toBe(5);
      expect(d + 7).toBeGreaterThan(engine.monthLength('solar-hijri', y, m));
    }
  });

  it('does not count months without a fifth weekday', () => {
    const e = series('gregorian', [2027, 1, 30], 'monthly', {
      position: { nth: 5, weekday: 6 },
      end: { count: 3 },
    });
    const all = ['2027/1/30', '2027/5/29', '2027/7/31'];
    expect(dates(e, 'gregorian', ...years('gregorian', 2027, 2028))).toEqual(all);
    const later = [day('gregorian', 2027, 6, 1), day('gregorian', 2028, 1, 1)] as const;
    expect(dates(e, 'gregorian', ...later)).toEqual(all.slice(2));
  });

  it('returns to the original day after a short month', () => {
    const e = series('gregorian', [2026, 1, 31], 'monthly');
    expect(dates(e, 'gregorian', ...years('gregorian', 2026, 2026)).slice(0, 4)).toEqual([
      '2026/1/31',
      '2026/2/28',
      '2026/3/31',
      '2026/4/30',
    ]);
  });

  it('moves a lunar series with an official correction, but not a single event', () => {
    const e = series('lunar-hijri', [1448, 10, 1], 'yearly');
    const calculated = day('lunar-hijri', 1448, 10, 1);
    const { year, month, day: d } = engine.fromDayNumber(calculated + 1, 'gregorian');
    // Synthetic record.
    const corrected = createCalendarEngine({
      lunarMonths: [
        {
          year: 1448,
          month: 10,
          start: { year, month, day: d },
          length: 29,
          status: 'official',
          sourceId: 'synthetic',
        },
      ],
    });
    const single = event(e.startDate);
    const range = [calculated - 3, calculated + 3] as const;
    expect(occurrencesBetween(corrected, [e], ...range, 'UTC')[0]?.firstDay).toBe(calculated + 1);
    expect(firstDayOf(corrected, e)).toBe(calculated + 1);
    expect(occurrencesBetween(corrected, [single], ...range, 'UTC')[0]?.firstDay).toBe(calculated);
  });
});

describe('interval, end and removed steps', () => {
  const all = years('gregorian', 2026, 2030);
  it('honours intervals', () => {
    expect(
      dates(
        series('gregorian', [2026, 1, 1], 'daily', { interval: 10, end: { count: 3 } }),
        'gregorian',
        ...all,
      ),
    ).toEqual(['2026/1/1', '2026/1/11', '2026/1/21']);
    expect(
      dates(
        series('gregorian', [2026, 1, 1], 'weekly', { interval: 2, end: { count: 3 } }),
        'gregorian',
        ...all,
      ),
    ).toEqual(['2026/1/1', '2026/1/15', '2026/1/29']);
    expect(
      dates(
        series('gregorian', [2026, 11, 5], 'monthly', { interval: 3, end: { count: 3 } }),
        'gregorian',
        ...all,
      ),
    ).toEqual(['2026/11/5', '2027/2/5', '2027/5/5']);
  });
  it('includes the final day', () => {
    const e = series('gregorian', [2026, 1, 1], 'weekly', { end: { until: '2026-01-15' } });
    expect(dates(e, 'gregorian', ...all)).toEqual(['2026/1/1', '2026/1/8', '2026/1/15']);
  });
  it('counts real occurrences only, also when the view starts late', () => {
    const e = series('gregorian', [2026, 1, 31], 'monthly', {
      missingDay: 'skip',
      end: { count: 3 },
    });
    expect(dates(e, 'gregorian', ...all)).toEqual(['2026/1/31', '2026/3/31', '2026/5/31']);
    const may = day('gregorian', 2026, 5, 1);
    expect(dates(e, 'gregorian', may, may + 300)).toEqual(['2026/5/31']);
  });
  it('leaves out removed steps without replacing them', () => {
    const e = series('gregorian', [2026, 1, 1], 'daily', { end: { count: 4 }, removed: [1, 2] });
    expect(dates(e, 'gregorian', ...all)).toEqual(['2026/1/1', '2026/1/4']);
  });
  it('gives the same result for a small window as for a large one', () => {
    for (const calendar of ['solar-hijri', 'gregorian', 'lunar-hijri'] as const) {
      const year = { 'solar-hijri': 1403, gregorian: 2024, 'lunar-hijri': 1446 }[calendar];
      for (const frequency of ['daily', 'weekly', 'monthly', 'yearly'] as const) {
        for (const missingDay of ['last-valid-day', 'next-valid-day', 'skip'] as const) {
          for (const end of [undefined, { count: 20 }]) {
            const e = series(calendar, [year, 1, 29], frequency, {
              interval: 2,
              missingDay,
              ...(end ? { end } : {}),
            });
            const from = firstDayOf(engine, e);
            const large = occurrencesBetween(engine, [e], from, from + 1500, 'UTC');
            const small = [];
            for (let d = from; d <= from + 1500; d += 1) {
              small.push(...occurrencesBetween(engine, [e], d, d, 'UTC'));
            }
            expect(small).toEqual(large);
          }
        }
      }
    }
  });
  it('stops at the end of the supported range', () => {
    const last = engine.range.last;
    const e = series('gregorian', [2026, 1, 31], 'monthly');
    expect(() => occurrencesBetween(engine, [e], last - 100, last, 'UTC')).not.toThrow();
  });
});

describe('days and time zones', () => {
  it('finds a long event from any of its days', () => {
    const e = event('2026-12-24', { endDate: '2027-01-02' });
    const d = day('gregorian', 2026, 12, 31);
    expect(occurrencesBetween(engine, [e], d, d, 'UTC')).toHaveLength(1);
    expect(occurrencesBetween(engine, [e], d + 3, d + 3, 'UTC')).toHaveLength(0);
  });

  const at = (startDate: string, start: string, end: string, zone: string, viewer: string) => {
    const e = event(startDate, { time: { start, end, zone } });
    const d = engine.toDayNumber({ calendar: 'gregorian', ...parts(startDate) });
    const [o] = occurrencesBetween(engine, [e], d - 2, d + 2, viewer);
    return { shift: o!.firstDay - d, length: o!.lastDay - o!.firstDay, ...o!.time };
  };
  const parts = (iso: string) => {
    const [year = 0, month = 0, d = 0] = iso.split('-').map(Number);
    return { year, month, day: d };
  };

  it('shows times in the zone of the viewer', () => {
    expect(at('2026-12-24', '01:00', '02:00', 'Asia/Tehran', 'Europe/Berlin')).toEqual({
      shift: -1,
      length: 0,
      start: '22:30',
      end: '23:30',
    });
    expect(at('2026-12-24', '10:00', '11:00', 'Asia/Tehran', 'Asia/Tehran')).toMatchObject({
      shift: 0,
      start: '10:00',
    });
  });
  it('does not touch the day after midnight', () => {
    expect(at('2026-12-24', '20:30', '21:30', 'UTC', 'Asia/Tehran')).toEqual({
      shift: 1,
      length: 0,
      start: '00:00',
      end: '01:00',
    });
    expect(at('2026-12-24', '20:00', '20:30', 'UTC', 'Asia/Tehran')).toEqual({
      shift: 0,
      length: 0,
      start: '23:30',
      end: '00:00',
    });
  });
  it('handles both clock changes', () => {
    // Berlin, 29 March 2026: 02:30 does not exist. 25 October 2026: 02:30 occurs twice.
    expect(at('2026-03-29', '02:30', '04:00', 'Europe/Berlin', 'Europe/Berlin').start).toBe(
      '03:30',
    );
    expect(at('2026-10-25', '02:30', '04:00', 'Europe/Berlin', 'UTC').start).toBe('00:30');
  });
  it('keeps the wall-clock time of a series across a clock change', () => {
    const e: PersonalEvent = {
      ...series('gregorian', [2026, 3, 28], 'daily', { end: { count: 3 } }),
      time: { start: '09:00', end: '10:00', zone: 'Europe/Berlin' },
    };
    const d = day('gregorian', 2026, 3, 28);
    const starts = (zone: string) =>
      occurrencesBetween(engine, [e], d, d + 5, zone).map((o) => o.time!.start);
    expect(starts('Europe/Berlin')).toEqual(['09:00', '09:00', '09:00']);
    expect(starts('UTC')).toEqual(['08:00', '07:00', '07:00']);
  });
});

describe('several weekdays', () => {
  // 2026-12-23 is a Wednesday.
  const weekly = (more: object) =>
    series('gregorian', [2026, 12, 23], 'weekly', { week: { days: [1, 3], start: 1 }, ...more });
  const range = [day('gregorian', 2026, 12, 1), day('gregorian', 2027, 2, 28)] as const;

  it('repeats on each day, from the start on', () => {
    expect(dates(weekly({ end: { count: 4 } }), 'gregorian', ...range)).toEqual([
      '2026/12/23',
      '2026/12/28',
      '2026/12/30',
      '2027/1/4',
    ]);
  });

  it('groups days into weeks by the first day of the week', () => {
    const every2 = { interval: 2, end: { count: 4 } };
    expect(dates(weekly(every2), 'gregorian', ...range)).toEqual([
      '2026/12/23',
      '2027/1/4',
      '2027/1/6',
      '2027/1/18',
    ]);
    // In a week from Wednesday to Tuesday, the following Monday belongs to the first week.
    const week = { days: [1, 3], start: 3 } as const;
    expect(dates(weekly({ ...every2, week }), 'gregorian', ...range)).toEqual([
      '2026/12/23',
      '2026/12/28',
      '2027/1/6',
      '2027/1/11',
    ]);
  });

  it('numbers steps the same for every range, and leaves out removed ones', () => {
    const e = weekly({ interval: 3, week: { days: [0, 1, 3, 6], start: 6 }, removed: [2, 5] });
    const steps = (from: number, to: number) =>
      occurrencesBetween(engine, [e], from, to, 'UTC').map((o) => `${o.firstDay}:${o.step}`);
    const [first, last] = range;
    const byDay = Array.from({ length: last - first + 1 }, (_, i) => steps(first + i, first + i));
    expect(steps(first, last)).toEqual(byDay.flat());
    expect(steps(first, last).length).toBeGreaterThan(8);
    expect(steps(first, last).some((s) => /:[25]$/.test(s))).toBe(false);
  });
});
