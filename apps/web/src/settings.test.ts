import { describe, expect, it } from 'vitest';
import { createLocalSettingsRepository, defaultSettings, parseSettings } from './settings';

const defaults = defaultSettings('en');

describe('settings', () => {
  it('uses the solar calendar, Persian digits and Saturday for Persian', () => {
    expect(defaultSettings('fa')).toMatchObject({
      primary: 'solar-hijri',
      digits: 'persian',
      weekStart: 6,
    });
  });

  it.each([null, 'text', 7, [], { locale: 'xx', weekStart: 9, categories: 'all', extra: 1 }])(
    'replaces invalid stored data: %j',
    (value) => expect(parseSettings(value, defaults)).toEqual(defaults),
  );

  it('keeps valid fields and drops unknown list entries', () => {
    const value = { locale: 'de', secondary: ['lunar-hijri', 'mayan'], categories: [] };
    expect(parseSettings(value, defaults)).toEqual({
      ...defaults,
      locale: 'de',
      secondary: ['lunar-hijri'],
      categories: [],
    });
  });

  it('round-trips through storage and survives broken or blocked storage', () => {
    const map = new Map<string, string>();
    const repository = createLocalSettingsRepository(() => ({
      getItem: (key) => map.get(key) ?? null,
      setItem: (key, value) => void map.set(key, value),
    }));
    const settings = defaultSettings('fa');
    expect(repository.save(settings)).toBe(true);
    expect(repository.load(defaults)).toEqual(settings);
    map.set('rojan.settings', '{broken');
    expect(repository.load(defaults)).toEqual(defaults);

    const blocked = createLocalSettingsRepository(() => {
      throw new Error('blocked');
    });
    expect(blocked.load(defaults)).toEqual(defaults);
    expect(blocked.save(settings)).toBe(false);
  });
});
