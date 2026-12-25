import type { PersonalEvent } from '@rojan/event-engine';
import { createLocalizer } from '@rojan/localization';
import { describe, expect, it } from 'vitest';
import { engine } from './calendar';
import { tableFile } from './table-file';

const today = engine.toDayNumber({ calendar: 'gregorian', year: 2026, month: 12, day: 24 });
const event = (part: Partial<PersonalEvent>): PersonalEvent => ({
  id: 'a',
  title: 'A',
  startDate: '2026-12-25',
  endDate: '2026-12-25',
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  ...part,
});
const lines = (events: PersonalEvent[], locale: 'fa' | 'en' | 'de' = 'en') => {
  const categories = [{ id: 'w', name: 'Work', color: 'blue' }] as const;
  const l10n = createLocalizer(locale, 'latin');
  const primary = locale === 'fa' ? 'solar-hijri' : 'gregorian';
  return tableFile({ events, categories }, l10n, primary, today);
};

describe('table file', () => {
  it('has a header and one line per event, in order', () => {
    const { name, text, type } = lines([
      event({ title: 'Later', startDate: '2027-01-02', endDate: '2027-01-03' }),
      event({
        title: 'Meeting',
        time: { start: '09:00', end: '10:00', zone: 'Asia/Tehran' },
        categoryId: 'w',
      }),
    ]);
    expect(name).toBe('rojan-2026-12-24.csv');
    expect(type).toBe('text/csv');
    const [header, first, second, end] = text.split('\r\n');
    expect(header).toMatch(/^\uFEFF"Title","Start","Start time","End"/);
    expect(first).toMatch(
      /^"Meeting","2026-12-25","09:00","2026-12-25","10:00","Asia\/Tehran","Work",/,
    );
    expect(second).toMatch(/^"Later","2027-01-02","","2027-01-03"/);
    expect(end).toBe('');
  });

  it('adds the date in the main calendar', () => {
    expect(lines([event({})], 'fa').text).toContain('"4 دی 1405"');
  });

  it('says in which calendar or on which days a series repeats', () => {
    const series = {
      interval: 1,
      calendar: 'solar-hijri',
      anchor: { year: 1405, month: 10, day: 4 },
      missingDay: 'last-valid-day',
      removed: [],
    } as const;
    const { text } = lines([
      event({ recurrence: { ...series, frequency: 'yearly' } }),
      event({
        recurrence: { ...series, frequency: 'weekly', week: { days: [1, 5], start: 1 } },
      }),
    ]);
    expect(text).toContain('"Yearly (Solar Hijri)"');
    expect(text).toContain('"Weekly (Monday, Friday)"');
  });

  it('separates with semicolons in German', () => {
    expect(lines([event({})], 'de').text).toContain('"A";"2026-12-25"');
  });

  it('keeps quotes and line breaks, and disarms formulas', () => {
    const { text } = lines([
      event({ title: '=HYPERLINK("http://x")', location: '+49 30', description: 'a "b"\nc' }),
    ]);
    expect(text).toContain(`"'=HYPERLINK(""http://x"")"`);
    expect(text).toContain(`"'+49 30"`);
    expect(text).toContain('"a ""b""\nc"');
  });
});
