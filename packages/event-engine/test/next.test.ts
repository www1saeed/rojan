import { describe, expect, it } from 'vitest';
import {
  checkTask,
  dayToIso,
  isoToDay,
  nextOf,
  occurrencesBetween,
  writeBackup,
  type PersonalEvent,
} from '../src/index';
import { day, engine, series } from './helpers';

const next = ({ startDate, recurrence }: PersonalEvent, after: number) =>
  nextOf(engine, startDate, recurrence!, after);

describe('the next day of a series', () => {
  it('goes on with the same days as the whole series', () => {
    const all = [
      series('solar-hijri', [1405, 6, 31], 'monthly'),
      series('solar-hijri', [1405, 6, 31], 'monthly', { missingDay: 'skip' }),
      series('gregorian', [2026, 1, 31], 'monthly', { missingDay: 'next-valid-day', interval: 2 }),
      series('lunar-hijri', [1448, 7, 30], 'yearly'),
      series('gregorian', [2027, 1, 1], 'weekly', {
        interval: 2,
        week: { days: [1, 5], start: 1 },
      }),
      series('gregorian', [2027, 1, 1], 'daily', { interval: 3 }),
      series('gregorian', [2027, 1, 29], 'monthly', { position: { nth: 5, weekday: 5 } }),
      series('gregorian', [2027, 1, 1], 'daily', { end: { count: 12 } }),
      series('solar-hijri', [1405, 1, 31], 'monthly', { missingDay: 'skip', end: { count: 4 } }),
    ];
    for (const event of all) {
      const until = isoToDay(engine, event.startDate) + 3000;
      const days = occurrencesBetween(engine, [event], 0, until, 'UTC').map((o) => o.eventDay);
      let current: PersonalEvent | undefined = event;
      const walked: number[] = [];
      while (current && walked.length < Math.min(20, days.length)) {
        const at = isoToDay(engine, current.startDate);
        walked.push(at);
        const found = next(current, at);
        if (!found) break;
        const startDate = dayToIso(engine, found.day);
        current = { ...current, startDate, endDate: startDate, recurrence: found.recurrence };
      }
      expect(walked).toEqual(days.slice(0, 20));
    }
  });

  it('can leave out several, and ends with the series', () => {
    const daily = series('gregorian', [2027, 1, 1], 'daily', { end: { count: 5 } });
    const first = day('gregorian', 2027, 1, 1);
    expect(next(daily, first + 2)).toMatchObject({
      day: first + 3,
      recurrence: { end: { count: 2 } },
    });
    expect(next(daily, first + 4)).toBeUndefined();
    const until = series('gregorian', [2027, 1, 1], 'weekly', { end: { until: '2027-01-14' } });
    expect(next(until, first)?.day).toBe(first + 7);
    expect(next(until, first + 7)).toBeUndefined();
  });

  it('belongs to a task only if it has a day and fits to it', () => {
    const { recurrence, startDate, createdAt, updatedAt } = series(
      'gregorian',
      [2027, 1, 1],
      'weekly',
      { week: { days: [1, 5], start: 1 } },
    );
    const task = { id: 'a', title: 'a', due: startDate, recurrence, createdAt, updatedAt };
    expect(checkTask(engine, task)).toEqual({ value: task });
    expect(checkTask(engine, { ...task, due: '2027-01-02' })).toEqual({ problem: 'recurrence' });
    const checked = checkTask(engine, { ...task, due: undefined });
    expect('value' in checked && checked.value).not.toHaveProperty('recurrence');
    const data = { events: [], categories: [], tasks: [checkedValue(task)] };
    expect(JSON.parse(writeBackup({ createdAt, data }))).toHaveProperty('schemaVersion', 7);
  });
});

const checkedValue = (input: unknown) => {
  const checked = checkTask(engine, input);
  if ('problem' in checked) throw new Error(checked.problem);
  return checked.value;
};
