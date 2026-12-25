import { describe, expect, it } from 'vitest';
import { datesOf, dayAt, engine, holidaysAfter } from './days';

const day = (year: number, month: number, date: number) =>
  engine.toDayNumber({ calendar: 'solar-hijri', year, month, day: date });

describe('dayAt', () => {
  it('is the day in the time zone', () => {
    const instant = new Date('2027-03-20T21:00:00Z');
    expect(dayAt(instant, 'Asia/Tehran')).toBe(dayAt(instant, 'Europe/Berlin') + 1);
    expect(dayAt(instant, 'Asia/Tehran')).toBe(day(1406, 1, 1));
  });
});

describe('datesOf', () => {
  it('begins with the main calendar and names each once', () => {
    expect(datesOf(day(1406, 1, 1), 'gregorian').map(({ calendar }) => calendar)).toEqual([
      'gregorian',
      'solar-hijri',
      'lunar-hijri',
    ]);
  });
});

describe('holidaysAfter', () => {
  it('finds the days of Nowruz, without the day itself', () => {
    const found = holidaysAfter(day(1406, 1, 1), 2);
    expect(found.map((holiday) => holiday.day)).toEqual([day(1406, 1, 2), day(1406, 1, 3)]);
  });

  it('says a day once, even with several holidays', () => {
    const days = holidaysAfter(day(1405, 1, 1), 40).map((holiday) => holiday.day);
    expect(new Set(days).size).toBe(days.length);
  });
});
