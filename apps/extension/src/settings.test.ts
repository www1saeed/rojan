import { describe, expect, it } from 'vitest';
import { defaultSettings, parseSettings, switchLanguage } from './settings';

describe('defaultSettings', () => {
  it('follow the language of the browser', () => {
    expect(defaultSettings('fa-IR')).toMatchObject({ locale: 'fa', digits: 'persian' });
    expect(defaultSettings('de')).toMatchObject({ locale: 'de', digits: 'latin' });
    expect(defaultSettings('fr-FR')).toMatchObject({ locale: 'en', digits: 'latin' });
  });
});

describe('switchLanguage', () => {
  it('changes the digits only if they were the usual ones', () => {
    const german = defaultSettings('de');
    expect(switchLanguage(german, 'fa').digits).toBe('persian');
    expect(switchLanguage({ ...german, digits: 'persian' }, 'en').digits).toBe('persian');
  });
});

describe('parseSettings', () => {
  const defaults = defaultSettings('en');

  it('replaces what is missing or wrong', () => {
    for (const value of [undefined, null, 'text', { locale: 'xx', occasions: 3 }]) {
      expect(parseSettings(value, defaults)).toEqual(defaults);
    }
  });

  it('keeps what is valid, also an empty choice', () => {
    const stored = { locale: 'fa', timeZone: 'Asia/Tehran', occasions: [], old: true };
    expect(parseSettings(stored, defaults)).toEqual({
      ...defaults,
      locale: 'fa',
      timeZone: 'Asia/Tehran',
      occasions: [],
    });
  });
});
