import { occurrencesBetween, toInstant, type PersonalEvent } from '@rojan/event-engine';
import ICAL from 'ical.js';
import { describe, expect, it } from 'vitest';
import { day, engine, event, NOW, series, today, write } from './helpers';

const berlin = { start: '09:30', end: '10:15', zone: 'Europe/Berlin' };
const lines = (text: string) => text.replaceAll('\r\n ', '').split('\r\n');
const property = (e: PersonalEvent, name: string) =>
  lines(write([e]).text).filter((line) => new RegExp(`^${name}[:;]`).test(line));

/** Start times as an independent implementation of the format reads them. */
function readStarts(text: string, limit: number): string[] {
  const calendar = new ICAL.Component(ICAL.parse(text));
  ICAL.TimezoneService.reset();
  for (const zone of calendar.getAllSubcomponents('vtimezone')) ICAL.TimezoneService.register(zone);
  const starts: string[] = [];
  for (const component of calendar.getAllSubcomponents('vevent')) {
    const parsed = new ICAL.Event(component);
    const iterator = parsed.iterator();
    for (let next = iterator.next(); next && starts.length < limit; next = iterator.next()) {
      starts.push(next.isDate ? next.toString() : next.toJSDate().toISOString().slice(0, 16));
    }
  }
  return starts;
}
function ownStarts(e: PersonalEvent, limit: number): string[] {
  const first = day('gregorian', 2020, 1, 1);
  return occurrencesBetween(engine, [e], first, first + 366 * 60, e.time?.zone ?? 'UTC')
    .slice(0, limit)
    .map(({ eventDay }) => {
      if (e.time) {
        const instant = toInstant(eventDay, e.time.start, e.time.zone);
        return new Date(instant).toISOString().slice(0, 16);
      }
      return new Date((eventDay - 2440588) * 86_400_000).toISOString().slice(0, 10);
    });
}

describe('single events', () => {
  it('writes all-day events with the day after as the end', () => {
    const e = event('2026-12-26', { endDate: '2026-12-31' });
    expect(property(e, 'DTSTART')).toEqual(['DTSTART;VALUE=DATE:20261226']);
    expect(property(e, 'DTEND')).toEqual(['DTEND;VALUE=DATE:20270101']);
  });

  it('writes times with their zone, and describes the zone', () => {
    const { text } = write([event('2026-12-24', { time: berlin })]);
    expect(text).toContain('\r\nDTSTART;TZID=Europe/Berlin:20261224T093000\r\n');
    expect(text).toContain('\r\nBEGIN:VTIMEZONE\r\nTZID:Europe/Berlin\r\n');
    expect(readStarts(text, 1)).toEqual(['2026-12-24T08:30']);
  });

  it('writes a zone that is only an offset so that others can read it', () => {
    const time = { start: '10:00', end: '11:00', zone: '+03:30' };
    const { text } = write([event('2026-12-24', { time })]);
    expect(text).toContain('\r\nDTSTART;TZID="+03:30":20261224T100000\r\n');
    expect(readStarts(text, 1)).toEqual(['2026-12-24T06:30']);
    const e = series('gregorian', [2026, 12, 24], 'daily', { removed: [1] }, { time });
    expect(property(e, 'EXDATE')).toEqual(['EXDATE;TZID="+03:30":20261225T100000']);
    expect(readStarts(write([e]).text, 5)).toEqual(ownStarts(e, 5));
  });

  it('writes UTC without a zone and leaves out the end of an event without length', () => {
    const e = event('2026-12-24', { time: { start: '10:00', end: '10:00', zone: 'UTC' } });
    expect(property(e, 'DTSTART')).toEqual(['DTSTART:20261224T100000Z']);
    expect(property(e, 'DTEND')).toEqual([]);
    expect(write([e]).text).not.toContain('VTIMEZONE');
  });

  it('writes reminders, category and escaped text', () => {
    const e = event('2026-12-24', {
      title: 'Tea; cake, and \\ more',
      description: 'Line 1\r\nLine 2\u0007\nEND:VEVENT',
      categoryId: 'c',
      reminders: [900, 0, -540],
    });
    const { text } = write([e], [{ id: 'c', name: 'Family, friends', color: 'green' }]);
    expect(lines(text)).toEqual(
      expect.arrayContaining([
        'SUMMARY:Tea\\; cake\\, and \\\\ more',
        'DESCRIPTION:Line 1\\nLine 2\\nEND:VEVENT',
        'CATEGORIES:Family\\, friends',
        'TRIGGER:-PT900M',
        'TRIGGER:PT0M',
        'TRIGGER:PT540M',
      ]),
    );
    const read = new ICAL.Event(
      new ICAL.Component(ICAL.parse(text)).getFirstSubcomponent('vevent')!,
    );
    expect(read.summary).toBe(e.title);
    expect(read.description).toBe('Line 1\nLine 2\nEND:VEVENT');
  });

  it('folds long lines after 75 bytes at most, without breaking characters', () => {
    const title = 'روژان 📅 '.repeat(30).trim();
    const { text } = write([event('2026-12-24', { title })]);
    expect(
      Math.max(...text.split('\r\n').map((l) => unescape(encodeURIComponent(l)).length)),
    ).toBeLessThan(76);
    expect(text).not.toMatch(/[\ud800-\udbff]\r\n/);
    expect(lines(text)).toContain(`SUMMARY:${title}`);
  });
});

describe('series, checked with an independent reader', () => {
  const g = 'gregorian';
  it.each<[string, PersonalEvent]>([
    ['daily', series(g, [2027, 3, 20], 'daily', { interval: 3 }, { time: berlin })],
    ['weekly', series(g, [2026, 12, 23], 'weekly', { end: { count: 5 } })],
    [
      'several weekdays, every other week',
      series(g, [2026, 12, 23], 'weekly', { interval: 2, week: { days: [1, 3, 6], start: 6 } }),
    ],
    ['monthly', series(g, [2027, 1, 15], 'monthly', { end: { until: '2027-06-15' } })],
    ['monthly on the 31st, last day', series(g, [2027, 1, 31], 'monthly')],
    [
      'monthly on the 31st, skipped',
      series(g, [2027, 1, 31], 'monthly', { missingDay: 'skip', end: { count: 6 } }),
    ],
    [
      'the second Friday',
      series(g, [2027, 1, 8], 'monthly', { position: { nth: 2, weekday: 5 }, removed: [2] }),
    ],
    [
      'the last Sunday in October',
      series(g, [2026, 10, 25], 'yearly', { position: { nth: -1, weekday: 0 } }, { time: berlin }),
    ],
    [
      'the fifth Saturday, seven times',
      series(g, [2027, 1, 30], 'monthly', { position: { nth: 5, weekday: 6 }, end: { count: 7 } }),
    ],
    ['yearly', series(g, [2026, 12, 31], 'yearly', {}, { time: berlin })],
    ['29 February, last day', series(g, [2028, 2, 29], 'yearly')],
    ['29 February, skipped', series(g, [2028, 2, 29], 'yearly', { missingDay: 'skip' })],
    ['solar, daily', series('solar-hijri', [1405, 10, 1], 'daily', { end: { count: 4 } })],
    ['removed occurrences', series(g, [2026, 12, 23], 'weekly', { removed: [0, 3] })],
    [
      'removed, with a time',
      series(g, [2027, 3, 1], 'monthly', { removed: [1] }, { time: berlin }),
    ],
    [
      'last day with a time late in the evening',
      series(
        g,
        [2027, 3, 1],
        'daily',
        { end: { until: '2027-03-05' } },
        { time: { start: '23:30', end: '23:45', zone: 'America/New_York' } },
      ),
    ],
  ])('%s', (_, e) => {
    const { text, expanded } = write([e]);
    expect(expanded).toBe(0);
    const starts = readStarts(text, 12);
    expect(starts.length).toBeGreaterThan(3);
    expect(starts).toEqual(ownStarts(e, 12));
  });

  it.each([
    ['solar', series('solar-hijri', [1403, 12, 30], 'yearly', { removed: [3] })],
    ['lunar', series('lunar-hijri', [1448, 9, 1], 'yearly', {}, { time: berlin })],
    [
      'the first Friday of a solar month',
      series('solar-hijri', [1405, 10, 4], 'monthly', { position: { nth: 1, weekday: 5 } }),
    ],
    ['the 30th or the last day', series('gregorian', [2027, 1, 30], 'monthly')],
    ['next day', series('gregorian', [2026, 1, 31], 'monthly', { missingDay: 'next-valid-day' })],
  ])('writes single events for five years: %s', (_, e) => {
    const { text, expanded } = write([e]);
    expect(expanded).toBe(1);
    expect(text).not.toContain('RRULE');
    const now = new Date(NOW).toISOString().slice(0, 10);
    const starts = readStarts(text, 1000);
    expect(starts).toEqual(ownStarts(e, 1000).filter((s) => s >= now && s < '2031-12-29'));
    expect(starts.length).toBeGreaterThan(3);
    const uids = lines(text).filter((line) => line.startsWith('UID:'));
    expect(new Set(uids).size).toBe(starts.length);
  });

  it('says if nothing is left of a series that is written one by one', () => {
    const ended = { end: { until: '2026-01-31' } };
    const e = series('solar-hijri', [1404, 1, 10], 'monthly', ended);
    expect(write([e])).toMatchObject({ written: 0, expanded: 1 });
    expect(write([e, event('2026-12-24')])).toMatchObject({ written: 1, expanded: 1 });
  });
});

it.each([
  'Europe/Berlin',
  'America/New_York',
  'Africa/Casablanca',
  'Australia/Lord_Howe',
  'Asia/Tehran',
])('describes %s as the platform knows it', (zone) => {
  const time = { start: '12:00', end: '13:00', zone };
  const e = series('gregorian', [2020, 1, 1], 'daily', { interval: 10 }, { time });
  const count = Math.floor((today + 9 * 365 - day('gregorian', 2020, 1, 1)) / 10);
  expect(readStarts(write([e]).text, count)).toEqual(ownStarts(e, count));
});
