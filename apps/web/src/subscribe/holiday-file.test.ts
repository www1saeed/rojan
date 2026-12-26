import { LOCALES } from '@rojan/localization';
import { describe, expect, it } from 'vitest';
import { CALENDAR_YEARS } from '../pages/addresses';
import { solarYear } from '../year/model';
import { holidayFile, holidayPath } from './holiday-file';

const NOW = Date.parse('2026-12-26T12:00:00Z');
const all = CALENDAR_YEARS.flatMap((year) => solarYear(year).holidays);

describe('holidayFile', () => {
  it('has every holiday once, with an ID of its own', () => {
    for (const locale of LOCALES) {
      const text = holidayFile(locale, NOW);
      const ids = [...text.matchAll(/^UID:(.*)\r$/gm)].map(([, id]) => id);
      expect(ids).toHaveLength(all.length);
      expect(new Set(ids).size).toBe(all.length);
    }
  });

  it('writes days without a time, and lines that are not too long', () => {
    const text = holidayFile('en', NOW);
    expect(text).toContain('DTSTART;VALUE=DATE:20270321\r\nDTEND;VALUE=DATE:20270322\r\n');
    expect(text).toContain('SUMMARY:Nowruz\r\n');
    for (const line of holidayFile('fa', NOW).split('\r\n')) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
  });

  it('keeps its address', () => {
    // Calendars all over the world ask for it, so this may never change.
    expect(LOCALES.map(holidayPath).sort()).toEqual([
      'ics/iran-holidays-de.ics',
      'ics/iran-holidays-en.ics',
      'ics/iran-holidays-fa.ics',
    ]);
  });
});
