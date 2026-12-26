import { dayToIso } from '@rojan/event-engine';
import { expect, it } from 'vitest';
import { engine } from '../calendar';
import { readShared } from './read';
import { sharedIn, type SharedText } from './shared';

// A Saturday
const TODAY = engine.toDayNumber({ calendar: 'gregorian', year: 2026, month: 12, day: 26 });
const read = (shared: SharedText) => {
  const { entry, notes } = readShared(shared, {
    today: TODAY,
    minute: 600,
    calendar: 'gregorian',
    weekStart: 1,
  });
  const { title, day, time } = entry;
  return { title, day: day && dayToIso(engine, day), time: time?.start, notes };
};

it('reads a short message completely', () => {
  expect(read({ text: 'Tomorrow 5 pm dentist' })).toEqual({
    title: 'dentist',
    day: '2026-12-27',
    time: '17:00',
    notes: '',
  });
});

it('finds day and time in an invitation of several lines', () => {
  const text = 'Birthday of Sara\n\nOn Friday\nat 6 pm\nhttps://example.com/2027/01/03';
  expect(read({ text })).toEqual({
    title: 'Birthday of Sara',
    day: '2027-01-01',
    time: '18:00',
    notes: text,
  });
});

it('understands Persian', () => {
  expect(read({ text: 'جلسه کاری\nفردا ساعت ۵' })).toMatchObject({
    title: 'جلسه کاری',
    day: '2026-12-27',
    time: '17:00',
  });
});

it('keeps a text without a day', () => {
  const link = 'https://example.com/12/05';
  expect(read({ title: 'A good recipe', text: link })).toEqual({
    title: 'A good recipe',
    day: undefined,
    time: undefined,
    notes: link,
  });
  expect(read({ text: link })).toMatchObject({ title: '', notes: link });
});

it('shortens a long title and keeps the whole text', () => {
  const text = 'word '.repeat(60).trim();
  const { title, notes } = read({ text });
  expect(title.length).toBeLessThanOrEqual(101);
  expect(title.endsWith('word…')).toBe(true);
  expect(notes).toBe(text);
});

it('takes a text from the address', () => {
  expect(sharedIn('?shared-title=A&shared-text=B%20C&shared-url=https%3A%2F%2Fx.org')).toEqual({
    title: 'A',
    text: 'B C\nhttps://x.org',
  });
  expect(sharedIn('?shared-text=See%20https%3A%2F%2Fx.org&shared-url=https%3A%2F%2Fx.org')).toEqual(
    { text: 'See https://x.org' },
  );
  expect(sharedIn('?shared-text=&shared-title=')).toBeUndefined();
  expect(sharedIn('?utm_source=x')).toBeUndefined();
});
