import { describe, expect, it } from 'vitest';
import { badgeAt, nextDayStart } from './badge';
import { defaultSettings } from './settings';

describe('badgeAt', () => {
  // In Tehran, Nowruz has begun already.
  const now = new Date('2027-03-20T21:00:00Z');
  const settings = { ...defaultSettings('fa'), timeZone: 'Asia/Tehran' } as const;

  it('has the day in the chosen calendar and digits', () => {
    expect(badgeAt(now, settings).text).toBe('۱');
    expect(badgeAt(now, { ...settings, badge: 'gregorian' }).text).toBe('21');
    expect(badgeAt(now, { ...settings, badge: 'off' }).text).toBe('');
  });

  it('names all dates and holidays, even without a number', () => {
    const { title } = badgeAt(now, { ...settings, locale: 'en', digits: 'latin', badge: 'off' });
    const lines = title.split('\n');
    expect(lines.slice(0, 3)).toEqual(['Sunday', '1 Farvardin 1406', '21 March 2027']);
    expect(lines.length).toBeGreaterThan(4);
  });
});

describe('nextDayStart', () => {
  const next = (now: string, zone: string) => new Date(nextDayStart(new Date(now), zone)).toJSON();

  it('is midnight in the time zone', () => {
    expect(next('2026-12-25T12:00:30Z', 'Asia/Tehran')).toBe('2026-12-25T20:30:00.000Z');
    expect(next('2026-12-25T20:30:00Z', 'Asia/Tehran')).toBe('2026-12-26T20:30:00.000Z');
    expect(next('2026-12-25T22:59:59Z', 'Europe/Berlin')).toBe('2026-12-25T23:00:00.000Z');
  });

  it('follows days of 23 and 25 hours', () => {
    expect(next('2027-03-27T23:00:00Z', 'Europe/Berlin')).toBe('2027-03-28T22:00:00.000Z');
    expect(next('2027-10-30T22:00:00Z', 'Europe/Berlin')).toBe('2027-10-31T23:00:00.000Z');
  });
});
