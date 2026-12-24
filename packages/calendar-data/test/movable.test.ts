import { describe, expect, it } from 'vitest';
import { bundledData, createBundledEngine, createEventCalendar } from '../src/index';
import { easterSunday } from '../src/easter';

const engine = createBundledEngine();
const calendar = createEventCalendar(engine, bundledData);
const iso = (day: number) => {
  const { year, month, day: d } = engine.fromDayNumber(day, 'gregorian');
  return [year, month, d].map((n) => String(n).padStart(2, '0')).join('-');
};
const all = calendar.between(
  engine.toDayNumber({ calendar: 'solar-hijri', year: 1405, month: 1, day: 1 }),
  engine.toDayNumber({ calendar: 'solar-hijri', year: 1406, month: 12, day: 29 }),
);
const found = (id: string) => all.filter(({ event }) => event.id === id);
const dates = (id: string) => found(id).map(({ day }) => iso(day));
const solar = (id: string) =>
  found(id).map(({ day }) => {
    const { year, month, day: d } = engine.fromDayNumber(day, 'solar-hijri');
    return `${year}/${month}/${d}`;
  });

describe('movable days', () => {
  it('knows Easter in the western and the Orthodox churches', () => {
    const easter = (kind: 'western' | 'orthodox', years: number[]) =>
      years.map((year) => iso(easterSunday(engine, kind, year)));
    // 1954, 1981 and 2049 are the exceptions of the western rule.
    expect(easter('western', [1954, 1981, 2008, 2024, 2025, 2026, 2027, 2028, 2038, 2049])).toEqual(
      [
        '1954-04-18',
        '1981-04-19',
        '2008-03-23',
        '2024-03-31',
        '2025-04-20',
        '2026-04-05',
        '2027-03-28',
        '2028-04-16',
        '2038-04-25',
        '2049-04-18',
      ],
    );
    expect(easter('orthodox', [2024, 2025, 2026, 2027, 2028])).toEqual([
      '2024-05-05',
      '2025-04-20',
      '2026-04-12',
      '2027-05-02',
      '2028-04-16',
    ]);
  });

  it('agrees with both official calendars', () => {
    expect(solar('ir-quds-day')).toEqual(['1405/12/14', '1406/12/6']);
    expect(solar('ir-carpet-washing-ritual-of-mashhad-e-ardehal')).toEqual([
      '1405/7/10',
      '1406/7/9',
    ]);
    expect(solar('ir-honouring-neighbours-day')).toEqual(['1405/12/25', '1406/12/24']);
  });

  it('passes on the status of the lunar date', () => {
    expect(found('ir-quds-day')[0]?.dateStatus).toBe('provisional');
    expect(found('christian-easter-sunday')[0]?.dateStatus).toBeUndefined();
  });

  it('places days before and after Easter, across months and years', () => {
    expect(dates('christian-good-friday')).toEqual(['2026-04-03', '2027-03-26']);
    expect(dates('christian-ash-wednesday')).toEqual(['2027-02-10', '2028-03-01']);
    expect(dates('christian-ascension-day')).toEqual(['2026-05-14', '2027-05-06']);
    expect(dates('christian-corpus-christi')).toEqual(['2026-06-04', '2027-05-27']);
  });

  it('finds weekdays by their place in the month, even past its end', () => {
    expect(dates('christian-first-sunday-of-advent')).toEqual(['2026-11-29', '2027-11-28']);
    expect(dates('christian-fourth-sunday-of-advent')).toEqual(['2026-12-20', '2027-12-19']);
    expect(dates('intl-mothers-day-international')).toEqual(['2026-05-10', '2027-05-09']);
    expect(dates('intl-world-leprosy-day')).toEqual(['2027-01-31', '2028-01-30']);
    expect(solar('ir-chaharshanbe-suri')).toEqual(['1405/12/25', '1406/12/24']);
  });

  it('finds a weekday that falls into the next year', () => {
    const [event] = bundledData.events;
    const rule = { calendar: 'gregorian', month: 12, weekday: 5, from: 28 } as const;
    const days = createEventCalendar(engine, { ...bundledData, events: [{ ...event!, rule }] });
    const range = (year: number) =>
      days
        .between(
          engine.toDayNumber({ calendar: 'gregorian', year, month: 12, day: 1 }),
          engine.toDayNumber({ calendar: 'gregorian', year: year + 1, month: 1, day: 31 }),
        )
        .map(({ day }) => iso(day));
    expect(range(2026)).toEqual(['2027-01-01']);
    expect(range(2027)).toEqual(['2027-12-31']);
  });

  it('starts Advent between 27 November and 3 December', () => {
    const advent = bundledData.events.find((e) => e.id === 'christian-first-sunday-of-advent')!;
    const wide = createEventCalendar(engine, {
      ...bundledData,
      supportedRange: { firstYear: 1390, lastYear: 1420 },
      events: [advent],
    });
    const day = (year: number, month: number, d: number) =>
      engine.toDayNumber({ calendar: 'gregorian', year, month, day: d });
    for (let year = 2012; year < 2040; year += 1) {
      const sundays = wide.between(day(year, 1, 1), day(year, 12, 31));
      expect(sundays).toHaveLength(1);
      expect(sundays[0]!.day).toBeGreaterThanOrEqual(day(year, 11, 27));
      expect(sundays[0]!.day).toBeLessThanOrEqual(day(year, 12, 3));
    }
  });
});
