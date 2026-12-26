import { describe, expect, it } from 'vitest';
import {
  createLocalSettingsRepository,
  defaultSettings,
  firstSettings,
  digitsFor,
  parseSettings,
  settingsForBackup,
  switchLanguage,
} from './settings';

const defaults = defaultSettings('en');

describe('settings', () => {
  it('keep the chosen services, even if there are none', () => {
    const defaults = defaultSettings('fa');
    expect(parseSettings({}, defaults).shareWith).toBeNull();
    expect(parseSettings({ shareWith: [] }, defaults).shareWith).toEqual([]);
    expect(parseSettings({ shareWith: ['mail', 'other', 'bale'] }, defaults).shareWith).toEqual([
      'bale',
      'mail',
    ]);
  });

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

  it('accepts only a complete place for prayer times', () => {
    const place = { latitude: 35.69, longitude: 51.42, zone: 'Asia/Tehran' };
    const parsed = (prayerPlace: unknown) => parseSettings({ prayerPlace }, defaults).prayerPlace;
    expect(parsed(place)).toEqual(place);
    const names = { fa: 'تهران', en: 'Tehran', de: 'Teheran' };
    expect(parsed({ ...place, names, more: 1 })).toEqual({ ...place, names });
    expect(parsed({ ...place, names: { fa: 'تهران' } })).toEqual(place);
    expect(parsed({ ...place, latitude: 91 })).toBeNull();
    expect(parsed({ ...place, longitude: '51' })).toBeNull();
    expect(parsed({ ...place, zone: 'Nowhere' })).toBeNull();
    expect(parsed(undefined)).toBeNull();
    // A backup from before 0.10 says nothing about a place.
    expect(parseSettings({}, { ...defaults, prayerPlace: place }).prayerPlace).toEqual(place);
  });

  it('keeps the location of the device out of a backup', () => {
    const place = { latitude: 35.69, longitude: 51.42, zone: 'Asia/Tehran' };
    const names = { fa: 'تهران', en: 'Tehran', de: 'Teheran' };
    const here = { ...defaults, prayerPlace: place };
    const city = { ...defaults, prayerPlace: { ...place, names } };
    expect(settingsForBackup(here)).not.toHaveProperty('prayerPlace');
    // The name of the city there is as private as the location.
    const near = { ...defaults, prayerPlace: { ...place, near: names } };
    expect(settingsForBackup(near)).not.toHaveProperty('prayerPlace');
    expect(parseSettings(near, defaults).prayerPlace).toEqual(near.prayerPlace);
    const nowhere = { ...defaults, prayerPlace: { ...place, near: null } };
    expect(parseSettings(nowhere, defaults).prayerPlace).toEqual(nowhere.prayerPlace);
    expect(parseSettings(settingsForBackup(here), here)).toEqual(here);
    expect(settingsForBackup(city)).toEqual(city);
    expect(settingsForBackup(defaults)).toEqual(defaults);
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

describe('firstSettings', () => {
  const storage = (stored?: string) => {
    const data = new Map(stored ? [['rojan.settings', stored]] : []);
    return {
      data,
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, value),
    };
  };

  it('takes the language of the address only from new visitors', () => {
    const fresh = storage();
    expect(firstSettings(() => fresh, 'de')).toEqual(defaultSettings('de'));
    expect(firstSettings(() => fresh, undefined).locale).toBe('de');
    const known = storage(JSON.stringify(defaultSettings('en')));
    expect(firstSettings(() => known, 'de').locale).toBe('en');
  });

  it('stores nothing on the start page', () => {
    const fresh = storage();
    expect(firstSettings(() => fresh, undefined)).toEqual(defaultSettings());
    expect(fresh.data.size).toBe(0);
  });
});
