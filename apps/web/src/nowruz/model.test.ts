import { describe, expect, it } from 'vitest';
import { engine, eventCalendar } from '../calendar';
import {
  eveningOfFires,
  IRAN,
  localTime,
  noticeAt,
  nowruzAt,
  nowruzEvent,
  nowruzOf,
  PLACES,
  remaining,
  unitName,
} from './model';

const TIME = Date.parse('2027-03-20T20:24:43Z');

describe('nowruzAt', () => {
  it('is the next one, and then the one that is on', () => {
    expect(nowruzAt(Date.parse('2026-12-26T00:00:00Z'))).toMatchObject({
      year: 1406,
      begun: false,
    });
    expect(nowruzAt(TIME - 1)).toMatchObject({ year: 1406, begun: false });
    expect(nowruzAt(TIME)).toMatchObject({ year: 1406, begun: true, time: TIME });
    expect(nowruzAt(TIME + 12 * 86_400_000)).toMatchObject({ year: 1406, begun: true });
    expect(nowruzAt(TIME + 13 * 86_400_000)).toMatchObject({ year: 1407, begun: false });
  });
});

describe('noticeAt', () => {
  it('starts thirty days before, and greets for thirteen days', () => {
    const at = (days: number) => noticeAt(TIME + days * 86_400_000);
    expect([-31, -30, -1, 0, 12, 13].map(at)).toEqual([
      undefined,
      '1406-countdown',
      '1406-countdown',
      '1406-greeting',
      '1406-greeting',
      undefined,
    ]);
  });
});

describe('remaining', () => {
  it('counts down to zero', () => {
    const at = (now: string) => Object.values(remaining(Date.parse(now), TIME));
    expect(at('2027-03-18T19:23:42Z')).toEqual([2, 1, 1, 1]);
    expect(at('2027-03-20T20:24:42.500Z')).toEqual([0, 0, 0, 1]);
    expect(at('2027-03-20T20:24:43Z')).toEqual([0, 0, 0, 0]);
    expect(at('2027-04-01T00:00:00Z')).toEqual([0, 0, 0, 0]);
  });
});

describe('unitName', () => {
  it('follows the number and the language', () => {
    expect([0, 1, 2].map((count) => unitName(count, 'days', 'en'))).toEqual([
      'days',
      'day',
      'days',
    ]);
    expect([1, 2].map((count) => unitName(count, 'hours', 'de'))).toEqual(['Stunde', 'Stunden']);
    expect(unitName(5, 'minutes', 'fa')).toBe('دقیقه');
  });
});

describe('localTime', () => {
  it('has the day and the time of the place', () => {
    const { day, clock, clockWithSeconds } = localTime(TIME, IRAN);
    expect(clockWithSeconds).toBe('23:54:43');
    expect(clock).toBe('23:54');
    expect(engine.fromDayNumber(day, 'solar-hijri')).toMatchObject({ month: 12, day: 29 });
    expect(localTime(TIME, 'Asia/Kabul')).toMatchObject({ day: day + 1, clock: '00:54' });
  });

  it('puts the places in the order of their clocks', () => {
    const order = PLACES.map(({ zone }) => {
      const { day, clock } = localTime(TIME, zone);
      return `${day} ${clock}`;
    });
    expect(order).toEqual([...order].sort());
  });
});

describe('eveningOfFires', () => {
  it('is the Tuesday that the calendar shows as Chaharshanbe Suri', () => {
    for (let year = 1395; year <= 1430; year += 1) {
      const evening = eveningOfFires(nowruzOf(year).day);
      expect(engine.weekday(evening)).toBe(2);
      const found = eventCalendar
        .between(evening, evening)
        .some(({ event }) => event.id === 'ir-chaharshanbe-suri');
      // The data of the calendar begins with 1405, at the end of which this is for 1406.
      if (year === 1406) expect(found, String(year)).toBe(true);
      expect(nowruzOf(year).day - evening).toBeLessThanOrEqual(8);
      expect(nowruzOf(year).day - evening).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('nowruzEvent', () => {
  it('is on the evening before 1 Farvardin 1406', () => {
    expect(nowruzEvent(nowruzOf(1406), 'Nowruz', '2026-12-26T00:00:00.000Z')).toMatchObject({
      startDate: '2027-03-20',
      time: { start: '23:54', zone: IRAN },
      reminders: [10, 0],
    });
  });
});
