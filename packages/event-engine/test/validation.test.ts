import { describe, expect, it } from 'vitest';
import { checkCategory, checkEvent } from '../src/index';
import { engine, event, series } from './helpers';

const time = { start: '10:00', end: '11:00', zone: 'Asia/Tehran' };
const valid = event('2026-12-24');
const yearly = series('solar-hijri', [1403, 12, 30], 'yearly');
const recurrence = yearly.recurrence!;
// 2026-12-24 is a Thursday.
const weekly = series('gregorian', [2026, 12, 24], 'weekly', { week: { days: [1, 4], start: 1 } });
const withWeek = (week: object) => ({
  ...weekly,
  recurrence: { ...weekly.recurrence, week: { days: [1, 4], start: 1, ...week } },
});

const withPosition = (position: object, frequency: 'monthly' | 'weekly' = 'monthly') =>
  series('gregorian', [2026, 12, 24], frequency, {
    position: { nth: 4, weekday: 4, ...position },
  });

describe('checkEvent', () => {
  it.each([
    ['all-day', valid],
    ['timed', { ...valid, time }],
    ['over midnight', { ...valid, endDate: '2026-12-25', time: { ...time, end: '01:00' } }],
    ['series', yearly],
    ['several weekdays', weekly],
    ['the fourth Thursday', withPosition({})],
    ['series with an end', { ...yearly, recurrence: { ...recurrence, end: { count: 3 } } }],
  ])('accepts: %s', (_, value) => expect(checkEvent(engine, value)).toEqual({ value }));

  it('accepts a person for a yearly all-day series only', () => {
    const person = { kind: 'birthday', yearKnown: true };
    const value = { ...yearly, person };
    expect(checkEvent(engine, value)).toEqual({ value });
    expect(checkEvent(engine, { ...value, person: { ...person, group: ' Chess ' } })).toEqual({
      value: { ...value, person: { ...person, group: 'Chess' } },
    });
    expect(checkEvent(engine, { ...valid, person })).toEqual({ problem: 'recurrence' });
    expect(checkEvent(engine, { ...value, time })).toEqual({ problem: 'recurrence' });
    const { position } = withPosition({}).recurrence!;
    expect(checkEvent(engine, { ...value, recurrence: { ...recurrence, position } })).toEqual({
      problem: 'recurrence',
    });
    const everySecond = { ...recurrence, interval: 2 };
    expect(checkEvent(engine, { ...value, recurrence: everySecond })).toEqual({
      problem: 'recurrence',
    });
    expect(checkEvent(engine, { ...value, person: { kind: 'pet', yearKnown: true } })).toEqual({
      problem: 'malformed',
    });
  });

  it('treats a single weekday like a plain weekly series', () => {
    const value = series('gregorian', [2026, 12, 24], 'weekly');
    expect(checkEvent(engine, withWeek({ days: [4] }))).toEqual({ value });
  });

  it('sorts reminders and drops double ones', () => {
    const value = { ...valid, time, reminders: [1440, 10] };
    expect(checkEvent(engine, { ...value, reminders: [10, 1440, 10] })).toEqual({ value });
    expect(checkEvent(engine, { ...valid, reminders: [] })).toEqual({ value: valid });
  });

  it('drops unknown fields and empty text', () => {
    const value = {
      ...valid,
      title: ' Test ',
      location: '',
      html: '<script>',
      __proto__: { a: 1 },
    };
    expect(checkEvent(engine, value)).toEqual({ value: valid });
  });

  it.each([
    [null, 'malformed'],
    [[valid], 'malformed'],
    [{ ...valid, id: 5 }, 'malformed'],
    [{ ...valid, title: '  ' }, 'title'],
    [{ ...valid, title: 'x'.repeat(301) }, 'text-length'],
    [{ ...valid, startDate: '2026-02-30' }, 'date'],
    [{ ...valid, startDate: '1500-01-01' }, 'date'],
    [{ ...valid, endDate: '2026-12-23' }, 'end-before-start'],
    [{ ...valid, time: { ...time, end: '09:59' } }, 'end-before-start'],
    [{ ...valid, time: { ...time, start: '24:00' } }, 'time'],
    [{ ...valid, time: { ...time, zone: 'Mars/Base' } }, 'time-zone'],
    [{ ...valid, updatedAt: 'yesterday' }, 'malformed'],
    [{ ...valid, time, reminders: [-5] }, 'reminder'],
    [{ ...valid, reminders: [-1440] }, 'reminder'],
    [{ ...valid, reminders: [50_000] }, 'reminder'],
    [{ ...valid, reminders: ['10'] }, 'reminder'],
    [{ ...valid, reminders: Array(11).fill(5) }, 'reminder'],
    [{ ...yearly, recurrence: { ...recurrence, interval: 0 } }, 'interval'],
    [{ ...yearly, recurrence: { ...recurrence, interval: 1.5 } }, 'interval'],
    [{ ...yearly, recurrence: { ...recurrence, end: { count: 0 } } }, 'count'],
    [{ ...yearly, recurrence: { ...recurrence, end: { until: '2020-01-01' } } }, 'until'],
    [{ ...yearly, recurrence: { ...recurrence, calendar: 'mayan' } }, 'recurrence'],
    [{ ...yearly, recurrence: { ...recurrence, removed: [-1] } }, 'recurrence'],
    [withWeek({ days: [1, 2] }), 'recurrence'],
    [withWeek({ days: [4, 4] }), 'recurrence'],
    [withWeek({ days: [4, 9] }), 'recurrence'],
    [withWeek({ start: 7 }), 'recurrence'],
    [withPosition({ nth: 3 }), 'recurrence'],
    [withPosition({ nth: 6 }), 'recurrence'],
    [withPosition({ weekday: 5 }), 'recurrence'],
    [withPosition({}, 'weekly'), 'recurrence'],
    [{ ...yearly, recurrence: { ...recurrence, week: { days: [1, 4], start: 1 } } }, 'recurrence'],
  ])('rejects %#: %s', (value, problem) => expect(checkEvent(engine, value)).toEqual({ problem }));
});

it('checks categories', () => {
  const category = { id: 'c', name: 'Family', color: 'green' };
  expect(checkCategory(category)).toEqual({ value: category });
  expect(checkCategory({ ...category, name: '' })).toEqual({ problem: 'title' });
  expect(checkCategory({ ...category, color: 'red;' })).toEqual({ problem: 'malformed' });
});
