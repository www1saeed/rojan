import { expect, it } from 'vitest';
import { applyChange, invertChange, type Category, type PersonalData } from '../src/index';
import { event } from './helpers';

const a = { ...event('2026-12-24'), id: 'a' };
const b = { ...event('2026-12-25'), id: 'b' };
const family: Category = { id: 'f', name: 'Family', color: 'green' };
const data: PersonalData = { events: [a, b], categories: [family] };
const sorted = ({ events, categories }: PersonalData) => ({
  events: [...events].sort((x, y) => x.id.localeCompare(y.id)),
  categories,
});

it('applies a change and restores the previous data', () => {
  const change = {
    events: {
      put: [
        { ...a, title: 'New' },
        { ...a, id: 'c' },
      ],
      remove: ['b', 'unknown'],
    },
    categories: { remove: ['f'] },
  };
  const after = applyChange(data, change);
  expect(after.events.map(({ id, title }) => [id, title])).toEqual([
    ['a', 'New'],
    ['c', 'Test'],
  ]);
  expect(after.categories).toEqual([]);
  expect(sorted(applyChange(after, invertChange(data, change)))).toEqual(data);
});
