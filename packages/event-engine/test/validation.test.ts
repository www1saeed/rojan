import { describe, expect, it } from 'vitest';
import { checkCategory, checkEvent } from '../src/index';
import { engine, event, series } from './helpers';

const time = { start: '10:00', end: '11:00', zone: 'Asia/Tehran' };
const valid = event('2026-12-24');
const yearly = series('solar-hijri', [1403, 12, 30], 'yearly');
const recurrence = yearly.recurrence!;

describe('checkEvent', () => {
  it.each([
    ['all-day', valid],
    ['timed', { ...valid, time }],
    ['over midnight', { ...valid, endDate: '2026-12-25', time: { ...time, end: '01:00' } }],
    ['series', yearly],
    ['series with an end', { ...yearly, recurrence: { ...recurrence, end: { count: 3 } } }],
  ])('accepts: %s', (_, value) => expect(checkEvent(engine, value)).toEqual({ value }));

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
    [{ ...yearly, recurrence: { ...recurrence, interval: 0 } }, 'interval'],
    [{ ...yearly, recurrence: { ...recurrence, interval: 1.5 } }, 'interval'],
    [{ ...yearly, recurrence: { ...recurrence, end: { count: 0 } } }, 'count'],
    [{ ...yearly, recurrence: { ...recurrence, end: { until: '2020-01-01' } } }, 'until'],
    [{ ...yearly, recurrence: { ...recurrence, calendar: 'mayan' } }, 'recurrence'],
    [{ ...yearly, recurrence: { ...recurrence, removed: [-1] } }, 'recurrence'],
  ])('rejects %#: %s', (value, problem) => expect(checkEvent(engine, value)).toEqual({ problem }));
});

it('checks categories', () => {
  const category = { id: 'c', name: 'Family', color: 'green' };
  expect(checkCategory(category)).toEqual({ value: category });
  expect(checkCategory({ ...category, name: '' })).toEqual({ problem: 'title' });
  expect(checkCategory({ ...category, color: 'red;' })).toEqual({ problem: 'malformed' });
});
