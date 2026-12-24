import { describe, expect, it } from 'vitest';
import {
  createLocalSettingsRepository,
  defaultSettings,
  digitsFor,
  parseSettings,
  switchLanguage,
} from './settings';

const defaults = defaultSettings('en');

describe('settings', () => {
  it('uses the solar calendar, Persian digits and Saturday for Persian', () => {
    expect(defaultSettings('fa')).toMatchObject({
      primary: 'solar-hijri',
      digits: 'persian',
      weekStart: 6,
    });
  });

  it('takes over what is usual in a language, but keeps own choices', () => {
    expect(switchLanguage(defaults, 'fa')).toEqual({
      locale: 'fa',
      primary: 'solar-hijri',
      digits: 'persian',
      weekStart: 6,
    });
    const own = { ...defaultSettings('de'), primary: 'solar-hijri', weekStart: 0 } as const;
    expect(switchLanguage(own, 'en')).toEqual({ locale: 'en', digits: 'latin' });
  });

  it('sets Gregorian dates apart in Persian, unless they are the main ones', () => {
    const persian = defaultSettings('fa');
    expect(digitsFor(persian, 'gregorian')).toBe('latin');
    expect(digitsFor(persian, 'lunar-hijri')).toBe('persian');
    expect(digitsFor({ ...persian, primary: 'gregorian' }, 'gregorian')).toBe('persian');
    expect(digitsFor({ ...persian, locale: 'de' }, 'gregorian')).toBe('persian');
  });

  it.each([null, 'text', 7, [], { locale: 'xx', weekStart: 9, occasions: 'all', extra: 1 }])(
    'replaces invalid stored data: %j',
    (value) => expect(parseSettings(value, defaults)).toEqual(defaults),
  );

  it('keeps valid fields and drops unknown list entries', () => {
    const value = { locale: 'de', secondary: ['lunar-hijri', 'mayan'], occasions: [] };
    expect(parseSettings(value, defaults)).toEqual({
      ...defaults,
      locale: 'de',
      secondary: ['lunar-hijri'],
      occasions: [],
    });
  });

  it('takes over the categories chosen before 0.5', () => {
    const occasions = (categories: unknown) => parseSettings({ categories }, defaults).occasions;
    expect(occasions(['national', 'religious'])).toEqual(defaults.occasions);
    expect(occasions(['national'])).toEqual(['holiday', 'national', 'ancient']);
    expect(occasions([])).toEqual([]);
    expect(parseSettings({ categories: [], occasions: ['holiday'] }, defaults).occasions).toEqual([
      'holiday',
    ]);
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
