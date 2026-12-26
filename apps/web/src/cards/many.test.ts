import type { PersonalEvent } from '@rojan/event-engine';
import { describe, expect, it } from 'vitest';
import { engine } from '../calendar';
import type { Design } from './design/model';
import {
  detailFor,
  fileNameOf,
  forRecipient,
  hasName,
  MOST,
  recipientsFrom,
  recipientsOf,
  withNames,
} from './many';

const today = engine.toDayNumber({ calendar: 'gregorian', year: 2026, month: 12, day: 26 });
const person = (title: string, kind: string, yearKnown: boolean, group?: string) =>
  ({
    id: title,
    title,
    startDate: '2010-01-05',
    endDate: '2010-01-05',
    recurrence: {
      frequency: 'yearly',
      interval: 1,
      calendar: 'gregorian',
      anchor: { year: 2010, month: 1, day: 5 },
      missingDay: 'last-valid-day',
      removed: [],
    },
    person: { kind, yearKnown, ...(group ? { group } : {}) },
  }) as unknown as PersonalEvent;
const years = (count: number) => `${count} years`;

describe('one card for many', () => {
  it('takes one name from each line', () => {
    const found = recipientsFrom(' Sara \n\nAli\nSara\n', [
      { name: 'Sara', years: 30 },
      { name: 'Ali', years: 5 },
      { name: 'Ali', years: 70 },
    ]);
    // Nobody knows which Ali is meant.
    expect(found).toEqual([{ name: 'Sara', years: 30 }, { name: 'Ali' }]);
    expect(recipientsFrom(Array.from({ length: 99 }, (_, i) => i).join('\n'), [])).toHaveLength(
      MOST,
    );
    expect(withNames('Sara\n', ['Ali', 'Sara', 'Ali'])).toBe('Sara\nAli');
  });

  it('never shows the age of somebody else', () => {
    expect(detailFor('30 years', 'birthday', { name: 'Ali', years: 5 }, years)).toBe('5 years');
    expect(detailFor('۳۰ سالگی', 'birthday', { name: 'Ali' }, years)).toBe('');
    expect(detailFor('My dear', 'birthday', { name: 'Ali', years: 5 }, years)).toBe('My dear');
    // The year of Nowruz is the same for everybody.
    expect(detailFor('1406', 'nowruz', { name: 'Ali', years: 5 }, years)).toBe('1406');
  });

  it('changes the name on a card and nothing else', () => {
    const text = { kind: 'text', x: 1, y: 2 };
    const design = {
      parts: [
        { ...text, id: 'a', role: 'name', text: 'Sara' },
        { ...text, id: 'b', role: 'detail', text: '30 years' },
        { ...text, id: 'c', text: 'Sara' },
        { id: 'd', kind: 'sticker' },
      ],
    } as unknown as Design;
    expect(hasName(design)).toBe(true);
    const parts = forRecipient(design, 'Ali', () => '').parts;
    expect(parts.map(({ id }) => id)).toEqual(['a', 'c', 'd']);
    expect(parts[0]).toEqual({ ...text, id: 'a', role: 'name', text: 'Ali' });
    expect(parts[1]).toMatchObject({ text: 'Sara' });
  });

  it('finds the people who fit the occasion', () => {
    const events = [
      person('Sara', 'birthday', true, 'family'),
      person('Sam', 'birthday', false),
      person('Ali and Mina', 'anniversary', false),
    ];
    expect(recipientsOf(events, today, 'birthday')).toEqual([
      { name: 'Sara', group: 'family', years: 17 },
      { name: 'Sam', group: undefined },
    ]);
    expect(recipientsOf(events, today, 'nowruz').map(({ name }) => name)).toEqual(['Sara', 'Sam']);
    expect(recipientsOf(events, today, 'anniversary').map(({ name }) => name)).toEqual([
      'Ali and Mina',
    ]);
  });

  it('gives every file a name that all systems accept', () => {
    expect(fileNameOf('birthday', 'سارا و علی')).toBe('rojan-birthday-سارا-و-علی.png');
    expect(fileNameOf('birthday', '../a:b?')).toBe('rojan-birthday-a-b.png');
    expect(fileNameOf('birthday', '❤')).toBe('rojan-birthday-card.png');
  });
});
