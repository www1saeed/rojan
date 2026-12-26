import type { PersonalData, Phrase } from '@rojan/event-engine';
import { describe, expect, it } from 'vitest';
import { idsOf, MOST_PHRASES, remember, replaceTitle, sortedPhrases, suggest } from './phrases';

const at = (n: number) => new Date(Date.UTC(2026, 11, 26, 0, n)).toISOString();
const phrase = (name: string, n: number): Phrase => ({
  id: name,
  name,
  createdAt: at(0),
  updatedAt: at(n),
});
const data = (phrases: Phrase[]): PersonalData => ({ events: [], categories: [], phrases });

describe('saved texts', () => {
  it('are kept once, as they were written last', () => {
    const { phrases } = remember(data([phrase('Milk', 1)]), ['milk ', 'Tea', 'tea', ' '], at(5));
    expect(phrases!.put!.map(({ id, name, updatedAt }) => [id, name, updatedAt])).toEqual([
      ['Milk', 'milk', at(5)],
      [expect.any(String), 'tea', at(5)],
    ]);
    expect(remember(data([]), ['', ' '], at(5))).toEqual({});
  });

  it('make room for new ones, the longest unused first', () => {
    const many = Array.from({ length: MOST_PHRASES }, (_, i) => phrase(`text ${i}`, i + 1));
    expect(remember(data(many), ['new'], at(9999)).phrases!.remove).toEqual(['text 0']);
    expect(remember(data(many), ['text 0'], at(9999)).phrases).not.toHaveProperty('remove');
  });

  it('of two devices count as one', () => {
    const both = [phrase('Milk', 1), { ...phrase('milk', 3), id: 'other' }, phrase('Tea', 2)];
    expect(sortedPhrases(both).map(({ name }) => name)).toEqual(['milk', 'Tea']);
    expect(idsOf(both, 'MILK')).toEqual(['Milk', 'other']);
    const { put, remove } = remember(data(both), ['Milk'], at(5)).phrases!;
    expect(put).toHaveLength(1);
    expect([put![0]!.id, ...remove!].sort()).toEqual(['Milk', 'other']);
  });

  it('leave the day and the time in the input', () => {
    expect(replaceTitle('tomorrow buy mi', 'buy mi', 'Buy milk')).toBe('tomorrow Buy milk');
    expect(replaceTitle('buy tomorrow mi', 'buy mi', 'Buy milk')).toBe('Buy milk tomorrow');
    expect(replaceTitle('', '', 'Buy milk')).toBe('Buy milk');
  });

  it('are offered by their beginning first, then by what was used last', () => {
    const all = [phrase('Buy milk', 9), phrase('Milk', 1), phrase('Milk and tea', 5)];
    const names = (typed: string) => suggest(all, typed).map(({ name }) => name);
    expect(names('mi')).toEqual(['Milk and tea', 'Milk', 'Buy milk']);
    expect(names('milk')).toEqual(['Milk and tea', 'Buy milk']);
    expect(names(' ')).toEqual([]);
    expect(suggest([phrase('نان‌سنگک', 1)], 'نان س')).toHaveLength(1);
    expect(suggest([phrase('كتاب', 1)], 'کتا')).toHaveLength(1);
  });
});
