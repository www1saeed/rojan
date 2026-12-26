import { dayToIso, isoToDay } from '@rojan/event-engine';
import { describe, expect, it } from 'vitest';
import { engine } from '../calendar';
import { findDay, findOccasions, findPages, findTasks } from './find';

const today = isoToDay(engine, '2026-12-26');
const NOW = '2026-12-26T10:00:00.000Z';

describe('search for everything', () => {
  it('knows a day in every calendar, but only if there is nothing else', () => {
    const find = (query: string, primary: 'solar-hijri' | 'gregorian' = 'solar-hijri') => {
      const day = findDay(query, { primary, weekStart: 6 }, today);
      return day === undefined ? undefined : dayToIso(engine, day);
    };
    expect(find('۱۳ فروردین')).toBe('2027-04-02');
    expect(find('13 Farvardin 1406', 'gregorian')).toBe('2027-04-02');
    expect(find('1406/1/13')).toBe('2027-04-02');
    expect(find('24. Dezember 2027')).toBe('2027-12-24');
    expect(find('morgen')).toBe('2026-12-27');
    for (const none of ['Yalda', '5', 'Tea tomorrow', 'every Friday', 'tomorrow at 5pm']) {
      expect(find(none), none).toBeUndefined();
    }
  });

  it('finds each occasion once, at its next time', () => {
    const found = findOccasions('yalda', today, 'fa');
    expect(found.map(({ event, day }) => [event.id, dayToIso(engine, day)])).toEqual([
      ['ir-yalda-night', '2027-12-21'],
    ]);
    const many = findOccasions('imam', today, 'en').map(({ event }) => event.id);
    expect(many.length).toBeGreaterThan(5);
    expect(new Set(many).size).toBe(many.length);
    expect(findOccasions('yalda', engine.range.last, 'en')).toEqual([]);
    const moon = findOccasions('Mond', today, 'de').map(({ event }) => event.title.de);
    expect(moon).not.toContain('Ostermontag');
  });

  it('finds pages in every language, those with the word in the title first', () => {
    const find = (query: string) => findPages(query, 'en', true).map(({ target }) => target);
    expect(find('Einstellungen')).toEqual(['settings']);
    expect(find('settings')[0]).toBe('settings');
    expect(find('Ostern')).toContain('history/easter');
    expect(find('ماه')).toContain('science/moon');
    expect(findPages('install', 'en', false).map(({ target }) => target)).not.toContain('install');
    expect(findPages('Einstellungen', 'en', true)[0]!.title).toBe('Settings');
    expect(find('xyzzy')).toEqual([]);
  });

  it('finds tasks by their list and checklist, the open ones first', () => {
    const base = { createdAt: NOW, updatedAt: NOW };
    const tasks = [
      { ...base, id: 'a', title: 'Shopping', doneAt: NOW },
      { ...base, id: 'b', title: 'x', steps: [{ id: '1', text: 'Shopping bag', done: false }] },
      { ...base, id: 'c', title: 'y', listId: 'l' },
      { ...base, id: 'd', title: 'z' },
    ];
    const lists = [{ ...base, id: 'l', name: 'Shopping' }];
    expect(findTasks('shopping', tasks, lists).map(({ id }) => id)).toEqual(['b', 'c', 'a']);
  });
});
