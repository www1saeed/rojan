import type { CalendarKind } from '@rojan/calendar-core';
import { dayToIso, type PersonalEvent } from '@rojan/event-engine';
import { expect, it } from 'vitest';
import { engine } from '../calendar';
import { dataIn, encode, MOST, readShared } from './link';
import { linkToPeople, newPeople, readSharedPeople } from './people-link';
import { readSharedTasks } from './task-link';

const NOW = '2026-12-26T12:00:00.000Z';
const someone = (
  title: string,
  [year, month, day]: readonly [number, number, number],
  part: Partial<PersonalEvent['person'] & object> = {},
  calendar: CalendarKind = 'solar-hijri',
): PersonalEvent => {
  const anchor = { year, month, day };
  const date = dayToIso(engine, engine.toDayNumber({ ...anchor, calendar }));
  return {
    id: title,
    title,
    description: 'Likes books',
    startDate: date,
    endDate: date,
    recurrence: {
      frequency: 'yearly',
      interval: 1,
      calendar,
      anchor,
      missingDay: 'last-valid-day',
      removed: [],
    },
    person: { kind: 'birthday', yearKnown: true, group: 'family', ...part },
    reminders: [540],
    createdAt: NOW,
    updatedAt: NOW,
  };
};
const read = (url: string) => readSharedPeople(dataIn(url)!, NOW);

it('brings a group to somebody else, without notes and reminders', () => {
  const people = [
    someone('سارا', [1370, 1, 5]),
    someone('Ali & Mina', [2010, 2, 28], { kind: 'anniversary', yearKnown: false }, 'gregorian'),
  ];
  const { url, left } = linkToPeople({ group: 'family', people }, 'fa');
  expect(left).toBe(0);
  const copy = read(url)!;
  expect(copy.group).toBe('family');
  copy.people.forEach((event, index) => {
    const { id: _, description, reminders, person, ...rest } = event;
    const { id, description: notes, reminders: own, person: before, ...original } = people[index]!;
    expect([rest, description, reminders]).toEqual([original, undefined, undefined]);
    expect(person).toEqual({ kind: before!.kind, yearKnown: before!.yearKnown });
    expect([id, notes, own]).not.toContain(undefined);
  });
  expect(newPeople(copy.people, people)).toEqual([]);
});

it('says how many did not fit', () => {
  const people = Array.from({ length: 60 }, (_, i) => someone(`نام خانوادگی ${i}`, [1370, 1, 5]));
  const { url, left } = linkToPeople({ people }, 'fa');
  expect(url.length).toBeLessThanOrEqual(MOST);
  expect(read(url)!.people).toHaveLength(60 - left);
  // Enough for a family
  expect(60 - left).toBeGreaterThanOrEqual(15);
});

it('reads somebody whose 30th day a corrected lunar month has lost', () => {
  const year = 1440;
  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const month = months.find((m) => engine.monthLength('lunar-hijri', year, m) === 29)!;
  const entry = (day: number, calendar = 2) => ['Sara', calendar, year, month, day, 0, 1, 0];
  const list = (...i: unknown[]) => readSharedPeople(encode({ v: 1, k: 'people', i }), NOW);
  const [event] = list(entry(30))!.people;
  expect(event!.recurrence!.anchor.day).toBe(30);
  expect(event!.startDate).toBe(
    dayToIso(engine, engine.toDayNumber({ calendar: 'lunar-hijri', year, month, day: 29 })),
  );
  expect(list(entry(31))).toBeUndefined();
});

it('finds those who are new, whoever knows the year', () => {
  const own = [someone('Sara', [1370, 1, 5], { yearKnown: false }), someone('Reza', [1360, 2, 6])];
  const shared = [someone('sara ', [1371, 1, 5]), someone('Reza', [1360, 2, 7])];
  expect(newPeople(shared, own)).toEqual([shared[1]]);
});

it('refuses what is no list of people', () => {
  const entry = ['Sara', 0, 1370, 1, 5, 0, 1, 0];
  const list = (i: unknown, part = {}) =>
    readSharedPeople(encode({ v: 1, k: 'people', i, ...part }), NOW);
  expect(list([entry])).toBeDefined();
  for (const wrong of [[], 'x', [['Sara', 9, 1370, 1, 5, 0, 1, 0]], [['', ...entry.slice(1)]]]) {
    expect(list(wrong)).toBeUndefined();
  }
  expect(list([['Sara', 0, 1370, 13, 5, 0, 1, 0]])).toBeUndefined();
  expect(list([entry], { g: 'x'.repeat(100) })).toBeUndefined();
  expect(list([entry], { v: 2 })).toBeUndefined();
  expect(readSharedPeople('abc', NOW)).toBeUndefined();
});

it('is not mistaken for an event or tasks', () => {
  const data = dataIn(linkToPeople({ people: [someone('Sara', [1370, 1, 5])] }, 'en').url)!;
  expect(readShared(data, 'x', NOW)).toBeUndefined();
  expect(readSharedTasks(data, NOW)).toBeUndefined();
});
