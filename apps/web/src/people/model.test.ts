import type { CalendarKind } from '@rojan/calendar-core';
import type { Person, PersonalEvent } from '@rojan/event-engine';
import { dayToIso } from '@rojan/event-engine';
import { createLocalizer } from '@rojan/localization';
import { describe, expect, it } from 'vitest';
import { engine } from '../calendar';
import { ageOn, entriesOf, groupsOf, numbersOf, peopleOf, roundDays } from './model';
import { groupNamed } from './texts';
import { titleOf, titlesOf } from './titles';

type Ymd = readonly [number, number, number];
const dayOf = (calendar: CalendarKind, [year, month, day]: Ymd) =>
  engine.toDayNumber({ calendar, year, month, day });
const greg = (...date: Ymd) => dayOf('gregorian', date);
const TODAY = greg(2026, 12, 26);

function birthday(
  title: string,
  date: Ymd,
  person: Partial<Person> = {},
  calendar: CalendarKind = 'gregorian',
): PersonalEvent {
  const iso = dayToIso(engine, dayOf(calendar, date));
  const [year, month, day] = date;
  return {
    id: title,
    title,
    startDate: iso,
    endDate: iso,
    recurrence: {
      frequency: 'yearly',
      interval: 1,
      calendar,
      anchor: { year, month, day },
      missingDay: 'last-valid-day',
      removed: [],
    },
    person: { kind: 'birthday', yearKnown: true, ...person },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

const numbers = (events: readonly PersonalEvent[]) =>
  numbersOf(peopleOf(events, TODAY), TODAY, 'gregorian');

describe('birthdays', () => {
  it('lists the next one first and today as the very first', () => {
    const events = [
      birthday('January', [1990, 1, 3]),
      birthday('Yesterday', [1990, 12, 25]),
      birthday('Today', [1990, 12, 26]),
    ];
    const found = entriesOf(events, TODAY);
    expect(found.map(({ event }) => event.title)).toEqual(['Today', 'January', 'Yesterday']);
    expect(found.map(({ next }) => next?.step)).toEqual([36, 37, 37]);
  });

  it('labels an occurrence with the age, if the year is known', () => {
    const l10n = createLocalizer('en', 'latin');
    const title = (person: Partial<Person>) =>
      titleOf(l10n, entriesOf([birthday('Sara', [1990, 1, 3], person)], TODAY)[0]!.next!);
    expect(title({})).toBe('Birthday of Sara (37)');
    expect(title({ yearKnown: false })).toBe('Birthday of Sara');
  });

  it('celebrates 30 Esfand on the 29th in common years', () => {
    const born = birthday('Leap', [1399, 12, 30], {}, 'solar-hijri');
    const [entry] = entriesOf([born], TODAY);
    expect(engine.fromDayNumber(entry!.next!.firstDay, 'solar-hijri')).toMatchObject({
      year: 1405,
      month: 12,
      day: 29,
    });
  });

  it('counts completed years in every calendar', () => {
    const birth = greg(2000, 2, 29);
    expect(ageOn(birth, greg(2026, 2, 27), 'gregorian')).toBe(25);
    expect(ageOn(birth, greg(2026, 2, 28), 'gregorian')).toBe(26);
    expect(ageOn(birth, birth, 'gregorian')).toBe(0);
    // A lunar year is about eleven days shorter.
    expect(ageOn(birth, greg(2026, 2, 28), 'lunar-hijri')).toBe(26);
    expect(ageOn(greg(1940, 1, 1), TODAY, 'lunar-hijri')).toBe(89);
  });

  it('recognizes a birthday by its title in every language', () => {
    const titles = titlesOf(birthday('Sara', [1990, 1, 3]));
    expect(titles).toEqual(['Sara', 'تولد Sara', 'Birthday of Sara', 'Geburtstag von Sara']);
  });

  it('does not make a second group of one that it knows', () => {
    expect(groupNamed(' family ')).toBe('family');
    expect(groupNamed('Freunde')).toBe('friends');
    expect(groupNamed('همکاران')).toBe('colleagues');
    expect(groupNamed(' + ')).toBe('+');
  });

  it('puts the known groups first', () => {
    const events = ['Chess', 'friends', 'family', 'Book club'].map((group) =>
      birthday(group, [1990, 1, 1], { group }),
    );
    expect(groupsOf([...events, birthday('X', [1990, 1, 1])])).toEqual([
      'family',
      'friends',
      'Book club',
      'Chess',
    ]);
  });
});

describe('numbers of a group', () => {
  it('leaves out who has no year, is not born yet or is an anniversary', () => {
    expect(
      numbers([
        birthday('No year', [1990, 1, 1], { yearKnown: false }),
        birthday('Wedding', [1990, 1, 1], { kind: 'anniversary' }),
        birthday('Unborn', [2027, 1, 1]),
      ]),
    ).toBeUndefined();
  });

  it('adds up the ages', () => {
    const found = numbers([
      birthday('Mother', [1960, 6, 1]), // 66
      birthday('Child', [2000, 6, 1]), // 26
      birthday('Father', [1956, 12, 27]), // 69, tomorrow 70
    ])!;
    expect(found.total).toBe(161);
    expect(found.average).toBeCloseTo(53.67, 2);
    expect([found.oldest.name, found.youngest.name]).toEqual(['Father', 'Child']);
    expect(found.back).toEqual({ year: 1865, before: 1925 });
    expect(found.month).toEqual({ month: 6, names: ['Mother', 'Child'] });
    expect(found.shared).toEqual([['Mother', 'Child']]);
  });

  it('finds the birthday that completes the next hundred years', () => {
    // 98 together: tomorrow 99, and on 1 June 100.
    const people = [birthday('A', [1956, 12, 27]), birthday('B', [1997, 6, 1])];
    expect(numbers(people)!.round).toEqual({ total: 100, day: greg(2027, 6, 1), name: 'B' });
  });

  it('finds who is twice as old as whom', () => {
    const { twice } = numbers([birthday('A', [1990, 1, 1]), birthday('B', [2010, 1, 1])])!;
    expect(twice).toMatchObject({ older: 'A', younger: 'B' });
    const day = twice!.day;
    expect(day - greg(1990, 1, 1)).toBe(2 * (day - greg(2010, 1, 1)));
  });

  it('gives a single person no company', () => {
    const found = numbers([birthday('A', [1990, 1, 1])])!;
    expect(found).toMatchObject({ total: 36, days: 0, shared: [] });
    expect(found.round).toBeUndefined();
    expect(found.back).toBeUndefined();
  });

  it('counts to the next thousand days', () => {
    expect(roundDays(TODAY - 999, TODAY)).toEqual({ days: 1000, day: TODAY + 1 });
    expect(roundDays(TODAY - 1000, TODAY)).toEqual({ days: 2000, day: TODAY + 1000 });
  });
});
