import { dayToIso } from '@rojan/event-engine';
import { describe, expect, it } from 'vitest';
import { engine } from '../calendar';
import { defaultSettings, parseSettings } from '../settings';
import {
  EMPTY_LIST,
  listFor,
  LONGEST_TASK,
  parseList,
  TASK_IDS,
  taskEvent,
  tasksOf,
  withDone,
} from './list';
import { eveningOfFires, nowruzOf } from './model';

const nowruz = nowruzOf(1406);

describe('the checklist before Nowruz', () => {
  it('has a day for every suggestion, in the order of the days', () => {
    const tasks = tasksOf(EMPTY_LIST, nowruz);
    expect(tasks).toHaveLength(TASK_IDS.length);
    const days = tasks.map(({ day }) => day!);
    expect(days).toEqual([...days].sort((a, b) => a - b));
    const dayOf = (id: string) => tasks.find((task) => task.id === id)!.day!;
    expect(dayToIso(engine, dayOf('sabzeh'))).toBe('2027-03-07');
    for (const year of [1406, 1407, 1408, 1409, 1410, 1411, 1412]) {
      const other = nowruzOf(year);
      const wood = tasksOf(EMPTY_LIST, other).find(({ id }) => id === 'wood')!.day!;
      expect(eveningOfFires(other.day) - wood).toBe(1);
    }
    // Sizdah Bedar is on the next day.
    expect(engine.fromDayNumber(dayOf('picnic') + 1, 'solar-hijri')).toMatchObject({
      month: 1,
      day: 13,
    });
  });

  it('begins again with the next year, but keeps what the user has added', () => {
    const own = [{ id: 'x', text: 'Call grandma' }];
    const list = withDone({ year: 1406, done: ['x'], hidden: ['eggs'], own }, 'sabzeh', true);
    expect(tasksOf(list, nowruz).filter(({ done }) => done)).toHaveLength(2);
    expect(listFor(list, 1407)).toEqual({ year: 1407, done: [], hidden: ['eggs'], own });
    expect(tasksOf(list, nowruzOf(1407)).map(({ id }) => id)).not.toContain('eggs');
    expect(withDone(list, 'x', false).done).toEqual(['sabzeh']);
  });

  it('survives broken data, and is in the settings', () => {
    for (const value of [null, 'x', [], { own: 7, done: {}, year: '1406' }]) {
      expect(parseList(value)).toEqual(EMPTY_LIST);
    }
    const own = [
      { id: 'a', text: 'x'.repeat(500) },
      { id: 'a', text: 'twice' },
      { id: 'eggs', text: 'a suggestion' },
      { id: 'b', text: ' ' },
      null,
    ];
    const list = parseList({ year: 1406, done: ['a', 3], hidden: ['eggs', 'toString'], own });
    expect(list).toEqual({
      year: 1406,
      done: ['a'],
      hidden: ['eggs'],
      own: [{ id: 'a', text: 'x'.repeat(LONGEST_TASK) }],
    });
    const settings = { ...defaultSettings('fa'), nowruzList: list };
    expect(parseSettings(JSON.parse(JSON.stringify(settings)), defaultSettings())).toEqual(
      settings,
    );
  });

  it('reminds at nine in the morning', () => {
    const now = '2026-12-26T00:00:00.000Z';
    const event = taskEvent('sabzeh', { title: 'Sabzeh', day: nowruz.day - 14, year: 1406, now });
    expect(event).toMatchObject({
      id: 'nowruz-1406-sabzeh',
      startDate: '2027-03-07',
      reminders: [-540],
    });
  });
});
