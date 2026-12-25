import { createCalendarEngine, type CalendarKind } from '@rojan/calendar-core';
import { describe, expect, it } from 'vitest';
import { bundledData, createBundledEngine, createEventCalendar } from '../src/index';

const engine = createBundledEngine();
const calendar = createEventCalendar(engine, bundledData);
const day = (kind: CalendarKind, year: number, month: number, d: number) =>
  engine.toDayNumber({ calendar: kind, year, month, day: d });
const ids = (dayNumber: number) => calendar.on(dayNumber).map(({ event }) => event.id);

describe('event calendar', () => {
  it('resolves solar rules without any uncertainty', () => {
    const [nowruz] = calendar.on(day('gregorian', 2026, 3, 21));
    expect(nowruz?.event.id).toBe('ir-nowruz-1');
    expect(nowruz?.dateStatus).toBeUndefined();
  });

  it('passes the status of a lunar date on to the occasion', () => {
    const [ashura] = calendar.on(day('lunar-hijri', 1448, 1, 10));
    expect(ashura?.event.id).toBe('ir-ashura');
    expect(ashura?.dateStatus).toBe('official');
  });

  it('places "last" on the final day of a month of either length', () => {
    for (const year of [1448, 1449]) {
      const length = engine.monthLength('lunar-hijri', year, 2);
      expect(ids(day('lunar-hijri', year, 2, length))).toContain('ir-imam-reza-martyrdom');
      expect(ids(day('lunar-hijri', year, 2, length - 1))).not.toContain('ir-imam-reza-martyrdom');
    }
  });

  it('follows an announced month instead of the calculation', () => {
    const start = day('lunar-hijri', 1448, 10, 1) + 1;
    const { year, month, day: d } = engine.fromDayNumber(start, 'gregorian');
    // Synthetic record: Shawwal starts one day later than calculated.
    const announced = createCalendarEngine({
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
    const eid = createEventCalendar(announced, bundledData)
      .between(start - 5, start + 5)
      .find(({ event }) => event.id === 'ir-eid-al-fitr');
    expect(eid).toMatchObject({ day: start, dateStatus: 'official' });
  });

  it('finds every occasion at least once in a covered year', () => {
    const found = calendar.between(
      day('solar-hijri', 1405, 1, 1),
      day('solar-hijri', 1405, 12, 29),
    );
    const missing = new Set(bundledData.events.map(({ id }) => id));
    for (const { event } of found) missing.delete(event.id);
    // 1405 is a common year.
    expect([...missing]).toEqual(['ir-esfand-30']);
  });

  it('reports years without data instead of implying that they have no holidays', () => {
    expect(calendar.covers(day('solar-hijri', 1405, 1, 1))).toBe(true);
    expect(calendar.covers(day('solar-hijri', 1404, 12, 29))).toBe(false);
    expect(calendar.covers(day('solar-hijri', 1407, 1, 1))).toBe(false);
    // The day of a professional group is known for the covered years only.
    expect(calendar.on(day('solar-hijri', 1407, 2, 1))).toEqual([]);
  });

  it('shows holidays on fixed solar days in other years, from the first documented one', () => {
    expect(ids(day('solar-hijri', 1359, 1, 12))).toEqual([]);
    expect(ids(day('solar-hijri', 1360, 1, 12))).toEqual(['ir-islamic-republic-day']);
    expect(ids(day('solar-hijri', 1368, 3, 14))).toEqual([]);
    expect(ids(day('solar-hijri', 1369, 3, 14))).toEqual(['ir-khomeini-death']);
    expect(ids(day('solar-hijri', 1346, 1, 1))).toEqual([]);
    // Leap years only.
    expect(ids(day('solar-hijri', 1403, 12, 30))).toEqual(['ir-esfand-30']);
  });

  it('marks holidays after the covered years as expected', () => {
    const expected = (year: number) =>
      calendar.on(day('solar-hijri', year, 1, 1)).map((found) => found.expected);
    expect(expected(1404)).toEqual([undefined]);
    expect(expected(1407)).toEqual([true]);
    expect(calendar.on(day('solar-hijri', 1406, 1, 1))[0]!.expected).toBeUndefined();
  });

  it('knows no other occasions outside the covered years', () => {
    const found = calendar.between(
      day('solar-hijri', 1408, 1, 1),
      day('solar-hijri', 1408, 12, 30),
    );
    expect(found).toHaveLength(11);
    expect(found.every(({ event }) => event.isHoliday && event.since)).toBe(true);
  });

  it('ends with the range of the calendars', () => {
    const { first, last } = engine.range;
    expect(calendar.between(first - 10, first)).toEqual([]);
    expect(calendar.on(first - 1)).toEqual([]);
    expect(calendar.between(last, last + 10).length).toBeLessThan(2);
  });

  it('names occasions of all calendars that are not holidays, after the holidays', () => {
    expect(ids(day('solar-hijri', 1405, 2, 1))).toContain('ir-saadi-day');
    expect(ids(day('gregorian', 2026, 5, 1))).toContain('intl-workers-day');
    expect(ids(day('lunar-hijri', 1448, 5, 5))).toContain('ir-nurses-day');
    expect(ids(day('lunar-hijri', 1448, 7, 13))).toEqual([
      'ir-imam-ali-birthday',
      'ir-fathers-day',
    ]);
  });

  it('follows the official calendars for the lunar months of 1405 and 1406', () => {
    // Days on which the official calendars put holidays that a calculation can miss.
    const of1405: [string, number, number][] = [
      ['ir-eid-al-adha', 3, 6],
      ['ir-ashura', 4, 4],
      ['ir-arbaeen', 5, 13],
      ['ir-imam-reza-martyrdom', 5, 22],
      ['ir-prophet-birthday', 6, 8],
      ['ir-fatima-martyrdom', 8, 22],
      ['ir-imam-ali-martyrdom', 12, 9],
      ['ir-eid-al-fitr', 12, 19],
    ];
    for (const [id, month, d] of of1405) {
      expect(ids(day('solar-hijri', 1405, month, d))).toContain(id);
    }
    const official: [string, number, number][] = [
      ['ir-ashura', 3, 25],
      ['ir-arbaeen', 5, 3],
      ['ir-imam-reza-martyrdom', 5, 12],
      ['ir-fatima-martyrdom', 8, 11],
      ['ir-mid-shaban', 10, 23],
      ['ir-eid-al-fitr', 12, 8],
    ];
    for (const [id, month, d] of official) {
      expect(ids(day('solar-hijri', 1406, month, d))).toContain(id);
    }
    const newYear = day('solar-hijri', 1406, 1, 1);
    expect(engine.fromDayNumber(newYear, 'lunar-hijri')).toMatchObject({ month: 10, day: 12 });
  });

  it('shows the nights of Qadr on the day on whose evening they begin', () => {
    for (const d of [18, 20, 22]) {
      expect(ids(day('lunar-hijri', 1449, 9, d))).toContain(`ir-qadr-night-${d + 1}-ramadan`);
      expect(ids(day('lunar-hijri', 1449, 9, d + 1)).join()).not.toContain('qadr');
    }
  });

  it('places days on the calendar that both official years agree on', () => {
    // Waqf Day follows the lunar calendar, although one year alone does not show it.
    expect(ids(day('solar-hijri', 1405, 6, 7))).toContain('ir-endowment-waqf-day');
    expect(ids(day('solar-hijri', 1406, 5, 28))).toContain('ir-endowment-waqf-day');
    expect(ids(day('solar-hijri', 1406, 2, 29))).toContain('ir-nomads-day');
    expect(ids(day('solar-hijri', 1406, 2, 9))).toContain('ir-psychologists-and-counsellors-day');
  });

  it('marks months that depend on a sighting of the moon as provisional', () => {
    const status = (year: number, month: number) =>
      engine.fromDayNumber(day('lunar-hijri', year, month, 1), 'lunar-hijri').status;
    expect(status(1449, 1)).toBe('official');
    expect(status(1449, 9)).toBe('provisional');
    expect(status(1449, 11)).toBe('calculated');
  });

  it('takes occasions only from a primary source or with a second source', () => {
    for (const { id, sourceIds, isHoliday, isOfficial } of bundledData.events) {
      if (isOfficial) continue;
      expect(
        sourceIds.some((source) => source.startsWith('wikipedia-')),
        id,
      ).toBe(true);
      if (!isHoliday) expect(sourceIds.length, id).toBeGreaterThan(1);
    }
  });

  it('claims nothing as official without a primary source', () => {
    const primary = new Set(
      bundledData.sources.filter((s) => s.authority === 'primary').map((s) => s.id),
    );
    for (const event of bundledData.events.filter((e) => e.isOfficial)) {
      expect(event.sourceIds.some((id) => primary.has(id))).toBe(true);
    }
  });
});
