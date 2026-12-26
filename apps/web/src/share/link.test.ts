import type { PersonalEvent } from '@rojan/event-engine';
import { describe, expect, it } from 'vitest';
import { dataIn, linkTo, readShared, sameEvent } from './link';

const NOW = '2026-12-26T10:00:00.000Z';
const event = (part: Partial<PersonalEvent> = {}): PersonalEvent => ({
  id: 'mine',
  title: 'شام با Müllers 🎉',
  startDate: '2027-01-02',
  endDate: '2027-01-02',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...part,
});
const through = (sent: PersonalEvent) =>
  readShared(dataIn(linkTo(sent, 'fa').url)!, 'new', NOW) as PersonalEvent;
const pack = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');

describe('a link to an event', () => {
  it('brings the event to another calendar', () => {
    const sent = event({
      endDate: '2027-01-03',
      time: { start: '20:00', end: '01:30', zone: 'Asia/Tehran' },
      location: 'تهران، خیابان ولیعصر',
      description: 'Bring?&#/+= "cake"\nand tea',
    });
    const { url, without } = linkTo(sent, 'fa');
    expect(url).toMatch(/^https:\/\/rojan\.1irani\.com\/fa\/event\/#[\w-]+$/);
    expect(without).toEqual([]);
    expect(through(sent)).toEqual({ ...sent, id: 'new', createdAt: NOW, updatedAt: NOW });
    expect(sameEvent(sent, through(sent))).toBe(true);
    expect(sameEvent(sent, through({ ...sent, title: 'Other' }))).toBe(false);
  });

  it('keeps series and birthdays', () => {
    const birthday = event({
      startDate: '1990-03-21',
      endDate: '1990-03-21',
      person: { kind: 'birthday', yearKnown: true, group: 'family' },
      description: 'Idea for a present',
      recurrence: {
        frequency: 'yearly',
        interval: 1,
        calendar: 'solar-hijri',
        anchor: { year: 1369, month: 1, day: 1 },
        missingDay: 'last-valid-day',
        removed: [3],
      },
    });
    const found = through(birthday);
    expect(found.recurrence).toEqual(birthday.recurrence);
    expect(found.person).toEqual({ kind: 'birthday', yearKnown: true });
    // Private notes about a person stay private.
    expect(found).not.toHaveProperty('description');
    expect(sameEvent(birthday, found)).toBe(true);
  });

  it('does not tell what is only for the own calendar', () => {
    const found = through(event({ categoryId: 'secret', reminders: [30] }));
    expect(found).not.toHaveProperty('categoryId');
    expect(found).not.toHaveProperty('reminders');
  });

  it('leaves out texts that are too long, and says so', () => {
    const long = linkTo(event({ description: 'x'.repeat(5000), location: 'Here' }), 'en');
    expect(long.url.length).toBeLessThanOrEqual(2000);
    expect(long.without).toEqual(['description']);
    expect(readShared(dataIn(long.url)!, 'a', NOW)?.location).toBe('Here');
    const both = linkTo(event({ description: 'x', location: 'y'.repeat(5000) }), 'en');
    expect(both.without).toEqual(['location', 'description']);
  });

  it('refuses what is broken or not an event', () => {
    const data = dataIn(linkTo(event(), 'en').url)!;
    expect(readShared(data.slice(0, -9), 'a', NOW)).toBeUndefined();
    expect(readShared('', 'a', NOW)).toBeUndefined();
    expect(readShared('%%%', 'a', NOW)).toBeUndefined();
    for (const value of [null, 1, [], { v: 2, t: 'a', s: '2027-01-01' }, { v: 1, t: 'a' }]) {
      expect(readShared(pack(value), 'a', NOW)).toBeUndefined();
    }
    expect(readShared(pack({ v: 1, t: 'a', s: '2027-02-30' }), 'a', NOW)).toBeUndefined();
    const time = { v: 1, t: 'a', s: '2027-01-01', h: ['10:00', '11:00', 'Nowhere'] };
    expect(readShared(pack(time), 'a', NOW)).toBeUndefined();
    expect(readShared(pack({ v: 1, t: 'a', s: '2027-01-01' }), 'a', NOW)?.title).toBe('a');
    expect(dataIn('https://example.org/')).toBeUndefined();
  });
});
