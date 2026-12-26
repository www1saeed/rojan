import { expect, it } from 'vitest';
import {
  continuesAt,
  EMPTY_PLAN,
  fitted,
  parsePlan,
  planFor,
  READING,
  restOf,
  tasksOn,
  tickOf,
  withoutTask,
  withPortion,
  withSpread,
  withTick,
} from './plan';
import { after, lastOf, partOf, spread, START, VERSES, type Portion } from './quran';
import { SURAH_NAMES } from './surah-names';

const plan = { ...EMPTY_PLAN, year: 1448 };
/** Each portion begins where the one before has ended. */
const joined = (portions: readonly Portion[]) =>
  portions.slice(1).every(({ from }, i) => `${after(portions[i]!.to)}` === `${from}`);

it('knows all surahs and verses', () => {
  expect(VERSES).toHaveLength(114);
  expect(VERSES.reduce((sum, count) => sum + count)).toBe(6236);
  for (const names of Object.values(SURAH_NAMES)) expect(new Set(names).size).toBe(114);
  expect(SURAH_NAMES.en[17]).toBe('Al-Kahf');
  expect(SURAH_NAMES.fa[17]).toBe('کهف');
  expect(after([114, 6])).toEqual(START);
});

it('spreads the whole Quran over any number of days', () => {
  for (let days = 1; days <= 30; days += 1) {
    const portions = spread(START, days);
    expect(portions).toHaveLength(days);
    expect(portions[0]!.from).toEqual(START);
    expect(portions.at(-1)!.to).toEqual([114, 6]);
    expect(joined(portions)).toBe(true);
  }
  expect(spread(START, 30).map(partOf)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
  // Nothing is left for the other days.
  expect(spread([78, 1], 5)).toEqual([{ from: [78, 1], to: [114, 6] }]);
});

it('goes on after what was read', () => {
  const started = withPortion(plan, 2, { from: [2, 1], to: [2, 200] });
  expect(continuesAt(started, 2)).toEqual(START);
  expect(continuesAt(started, 5)).toEqual([2, 201]);
  // Planned, but not read
  expect(restOf(started, 5)).toEqual({ from: START, day: 5 });
  const read = withTick(started, tickOf(2, READING), true);
  const next = withSpread(read, 5, 29);
  expect(next.portions[2]).toEqual(started.portions[2]);
  expect(next.portions[5]!.from).toEqual([2, 201]);
  expect(next.portions[29]!.to).toEqual([114, 6]);
  expect(next.done).toEqual(['2:quran']);
  // What was read today stays.
  const today = withTick(next, tickOf(5, READING), true);
  expect(restOf(today, 5).day).toBe(6);
  expect(withSpread(today, 5, 29).portions[5]).toEqual(next.portions[5]);
});

it('loses nothing if the month is shorter than expected', () => {
  const tasks = [{ id: 'a', text: 'Call', day: 30 }];
  const long = withTick({ ...withSpread(plan, 1, 30), tasks }, '29:quran', true);
  expect(fitted(long, 30)).toBe(long);
  const short = fitted(long, 29);
  expect(Object.keys(short.portions)).toHaveLength(29);
  expect(short.portions[29]).toEqual({ from: [67, 1], to: [114, 6] });
  expect(short.tasks[0]!.day).toBe(29);
  expect(short.done).toEqual([]);
  expect(fitted(short, 29)).toEqual(short);
});

it('has tasks for one day and for every day, which stay for the next year', () => {
  const tasks = [
    { id: 'a', text: 'Call', day: 3 },
    { id: 'b', text: 'Give' },
  ];
  const full = { ...plan, tasks, done: ['3:a', '3:b', '4:b'] };
  expect(tasksOn(full, 3)).toHaveLength(2);
  expect(tasksOn(full, 4)).toEqual([tasks[1]]);
  expect(withoutTask(full, 'b')).toEqual({ ...plan, tasks: [tasks[0]], done: ['3:a'] });
  expect(planFor(full, 1448)).toBe(full);
  expect(planFor(full, 1449)).toEqual({ ...EMPTY_PLAN, year: 1449, tasks: [tasks[1]] });
});

it('reads back what was stored, and nothing that is broken', () => {
  const good = withTick(
    {
      ...withPortion(plan, 1, { from: START, to: lastOf(2) }),
      tasks: [{ id: 'a', text: 'Call', day: 3 }],
    },
    '1:quran',
    true,
  );
  expect(parsePlan(JSON.parse(JSON.stringify(good)))).toEqual(good);
  for (const value of [null, 'x', 5, [], { portions: 'x', tasks: {}, done: 1, year: '1' }]) {
    expect(parsePlan(value)).toEqual(EMPTY_PLAN);
  }
  const portion = (from: unknown, to: unknown, day = 1) =>
    parsePlan({ portions: { [day]: { from, to } } }).portions;
  for (const wrong of [
    portion([1, 8], [2, 1]),
    portion([2, 5], [2, 4]),
    portion([0, 1], [2, 4]),
    portion([1, 1], [115, 1]),
    portion([1, 1.5], [2, 1]),
    portion([1, 1], [2, 1], 31),
  ]) {
    expect(wrong).toEqual({});
  }
  const task = { id: 'a', text: 'Call' };
  expect(
    parsePlan({ tasks: [task, task, { id: READING, text: 'x' }, { id: 'c', text: ' ' }, null] })
      .tasks,
  ).toEqual([task]);
});
