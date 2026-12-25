import { describe, expect, it } from 'vitest';
import { asksFor, isOutdated, PAGES, placeOf, to } from './addresses';

describe('addresses', () => {
  it('has a path for each page and language, and keeps the calendar behind a "#"', () => {
    expect(to('history/easter', 'de')).toBe('/de/history/easter/');
    expect(to('about', 'fa')).toBe('/fa/about/');
    expect(to('month', 'fa')).toBe('/');
    expect(to('month', 'en')).toBe('/en/');
    expect(to('week', 'fa')).toBe('/#week');
    expect(to('settings', 'de', '/rojan/')).toBe('/rojan/de/#settings');
  });

  it('finds the way back', () => {
    for (const locale of ['fa', 'de', 'en'] as const) {
      for (const page of PAGES) {
        const [view, subpage = ''] = page.split('/');
        expect(placeOf(to(page, locale), '')).toEqual({ view, subpage, locale });
        expect(placeOf(to(page, locale, '/rojan/'), '', '/rojan/')).toMatchObject({ view });
      }
    }
    expect(placeOf('/de/', '#week')).toEqual({ view: 'week', subpage: '', locale: 'de' });
    expect(placeOf('/', '')).toEqual({ view: 'month', subpage: '', locale: undefined });
    expect(placeOf('/nothing/here', '#nothing')).toMatchObject({ view: 'month' });
  });

  it('recognises links from before', () => {
    expect(isOutdated('/', '#history/easter')).toBe(true);
    expect(isOutdated('/', '#week')).toBe(false);
    expect(isOutdated('/de/history/', '')).toBe(false);
  });

  it('lets an address choose the language of a page, but not of the calendar', () => {
    expect(asksFor(placeOf('/de/history/', ''))).toBe('de');
    expect(asksFor(placeOf('/de/', '#week'))).toBeUndefined();
  });
});
