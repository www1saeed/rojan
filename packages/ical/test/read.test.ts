import {
  occurrencesBetween,
  toInstant,
  type PersonalData,
  type PersonalEvent,
} from '@rojan/event-engine';
import ICAL from 'ical.js';
import { describe, expect, it } from 'vitest';
import { planImport, readCalendar, type ReadCalendar } from '../src/index';
import { day, engine, event, NOW, series, write } from './helpers';

const file = (...lines: string[]) =>
  ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:test', ...lines, 'END:VCALENDAR', ''].join('\r\n');
const vevent = (...lines: string[]) => [
  'BEGIN:VEVENT',
  'UID:u1',
  'DTSTAMP:20261201T000000Z',
  'SUMMARY:Test',
  ...lines,
  'END:VEVENT',
];
const options = { engine, zone: 'Europe/Berlin', now: NOW, untitled: '(no title)' };
const read = (text: string): ReadCalendar => {
  const result = readCalendar(text, options);
  if ('problem' in result) throw new Error(result.problem);
  return result.calendar;
};
const one = (...lines: string[]) => {
  const { events, skipped } = read(file(...vevent(...lines)));
  expect(skipped).toEqual([]);
  expect(events).toHaveLength(1);
  return events[0]!;
};
const reason = (...lines: string[]) => {
  const { events, skipped } = read(file(...vevent(...lines)));
  expect(events).toEqual([]);
  return skipped[0]?.reason;
};

describe('dates and times', () => {
  it('reads all-day events, with or without a proper end', () => {
    const start = 'DTSTART;VALUE=DATE:20261226';
    expect(one(start, 'DTEND;VALUE=DATE:20261231').event.endDate).toBe('2026-12-30');
    expect(one(start, 'DTEND;VALUE=DATE:20261226').event.endDate).toBe('2026-12-26');
    expect(one(start, 'DURATION:P2D').event.endDate).toBe('2026-12-27');
    const { event } = one(start);
    expect(event).toMatchObject({ startDate: '2026-12-26', endDate: '2026-12-26' });
    expect(event.time).toBeUndefined();
  });

  it.each([
    ['UTC', 'DTSTART:20261224T230000Z', 'DTEND:20261225T000000Z', '2026-12-25', '00:00', '01:00'],
    ['none', 'DTSTART:20261224T230000', 'DURATION:PT90M', '2026-12-24', '23:00', '00:30'],
    [
      'two zones',
      'DTSTART;TZID=Europe/Berlin:20261224T100000',
      'DTEND;TZID=Asia/Tehran:20261224T133000',
      '2026-12-24',
      '10:00',
      '11:00',
    ],
  ])('reads times: %s', (_, start, end, startDate, from, to) => {
    const { event } = one(start, end);
    expect(event).toMatchObject({
      startDate,
      time: { start: from, end: to, zone: 'Europe/Berlin' },
    });
  });

  it.each([
    ['Asia/Tehran', 'Asia/Tehran'],
    ['"W. Europe Standard Time"', 'Europe/Berlin'],
    ['Iran Standard Time', 'Asia/Tehran'],
    ['/freeassociation.sourceforge.net/Europe/Paris', 'Europe/Paris'],
  ])('understands the zone %s', (id, zone) => {
    expect(one(`DTSTART;TZID=${id}:20261224T100000`).event.time?.zone).toBe(zone);
  });

  it('says when a file names no zone, and when seconds are cut off', () => {
    expect(one('DTSTART:20261224T100000').floating).toBe(true);
    const { floating, lost } = one('DTSTART:20261224T100030Z');
    expect({ floating, lost }).toEqual({ floating: false, lost: ['DTSTART'] });
  });

  it.each([
    ['date', 'DTSTART:20260230T100000Z'],
    ['date', 'DTSTART:16000101T100000Z'],
    ['date', 'LOCATION:Here'],
    ['date', 'DTSTART:20261224T100000Z', 'DTEND:20261223T100000Z'],
    ['date', 'DTSTART:20261224T100000Z', 'DTEND:20261224T090000Z'],
    ['date', 'DTSTART:20261224T100000Z', 'DURATION:-PT5M'],
    ['date', 'DTSTART;VALUE=DATE:20261224', 'DTEND:20261224T090000Z'],
    ['time-zone', 'DTSTART;TZID=Customized Time Zone:20261224T100000'],
    ['invalid', 'DTSTART:20261224T100000Z', 'this line is broken'],
    ['cancelled', 'DTSTART:20261224T100000Z', 'STATUS:CANCELLED'],
  ])('leaves out with the reason "%s": %s %s', (expected, ...lines) => {
    expect(reason(...lines)).toBe(expected);
  });
});

describe('text and other fields', () => {
  const start = 'DTSTART;VALUE=DATE:20261224';

  it('unescapes and unfolds text and takes HTML as plain text', () => {
    const { event, category } = one(
      start,
      'DESCRIPTION:One\\, two\\; <b>three</b>\\nfo',
      ' ur \\\\n',
      'LOCATION;LANGUAGE=de;X="a:b;c":Köln',
      'CATEGORIES:Family\\, friends',
    );
    expect(event.description).toBe('One, two; <b>three</b>\nfour \\n');
    expect(event.location).toBe('Köln');
    expect(category).toBe('Family, friends');
  });

  it('names every field it cannot keep, and no others', () => {
    const { lost } = one(
      start,
      'ATTENDEE;CN="Mina":mailto:a@example.org',
      'ATTENDEE:mailto:b@example.org',
      'URL:https://example.org',
      'CATEGORIES:A,B',
      'TRANSP:OPAQUE',
      'STATUS:CONFIRMED',
      'LOCATION:',
      'X-MICROSOFT-CDO-BUSYSTATUS:BUSY',
      'X-GOOGLE-CONFERENCE:https://example.org/meet',
    );
    expect(lost).toEqual(['ATTENDEE', 'CATEGORIES', 'URL', 'X-GOOGLE-CONFERENCE']);
  });

  it('cuts off text that is too long, and says so', () => {
    const { event, lost } = one(start, `DESCRIPTION:${'x'.repeat(20_001)}`);
    expect(event.description).toHaveLength(20_000);
    expect(lost).toEqual(['DESCRIPTION']);
  });

  it('gives events without a title one', () => {
    const text = file(...vevent(start)).replace('SUMMARY:Test\r\n', '');
    expect(read(text).events[0]?.event.title).toBe('(no title)');
  });

  const alarm = (trigger: string, action = 'DISPLAY') => [
    'BEGIN:VALARM',
    `ACTION:${action}`,
    trigger,
    'END:VALARM',
  ];
  it('reads reminders', () => {
    const time = 'DTSTART:20261224T100000Z';
    const { event, lost } = one(
      time,
      ...alarm('TRIGGER:-PT15M'),
      ...alarm('TRIGGER;RELATED=START:-P1DT2H', 'AUDIO'),
      ...alarm('TRIGGER:PT0S'),
      ...alarm('TRIGGER;VALUE=DATE-TIME:19760401T005545Z', 'NONE'),
    );
    expect(event.reminders).toEqual([1560, 15, 0]);
    expect(lost).toEqual([]);
    expect(one(start, ...alarm('TRIGGER:PT9H')).event.reminders).toEqual([-540]);
    for (const [trigger, action] of [
      ['TRIGGER;RELATED=END:-PT5M'],
      ['TRIGGER:PT5M'],
      ['TRIGGER:-P9W'],
      ['TRIGGER:-PT5M', 'EMAIL'],
      ['TRIGGER;VALUE=DATE-TIME:20261224T090000Z'],
    ]) {
      const { event, lost } = one(time, ...alarm(trigger!, action));
      expect([event.reminders, lost]).toEqual([undefined, ['VALARM']]);
    }
  });
});

describe('repetition', () => {
  const starts = (e: PersonalEvent) => {
    const first = day('gregorian', 2026, 1, 1);
    return occurrencesBetween(engine, [e], first, first + 366 * 13, e.time?.zone ?? 'UTC')
      .slice(0, 15)
      .map(({ eventDay }) => toInstant(eventDay, e.time?.start ?? '00:00', e.time?.zone ?? 'UTC'));
  };

  it.each([
    ['20261224', 'FREQ=DAILY'],
    ['20261224', 'FREQ=DAILY;INTERVAL=3;COUNT=7'],
    ['20261224', 'FREQ=DAILY;BYDAY=MO,TU,WE,TH,FR'],
    ['20261224', 'FREQ=WEEKLY'],
    ['20261224', 'FREQ=WEEKLY;WKST=SU;BYDAY=TH'],
    ['20261224', 'FREQ=WEEKLY;INTERVAL=2;BYDAY=SU,TH'],
    ['20261224', 'FREQ=WEEKLY;INTERVAL=2;BYDAY=SU,TH;WKST=SU;COUNT=9'],
    ['20261224', 'FREQ=MONTHLY;UNTIL=20270624'],
    ['20261231', 'FREQ=MONTHLY'],
    ['20261130', 'FREQ=MONTHLY;BYMONTHDAY=-1'],
    ['20261224', 'FREQ=MONTHLY;BYDAY=4TH'],
    ['20261224', 'FREQ=MONTHLY;BYDAY=TH;BYSETPOS=4'],
    ['20261231', 'FREQ=MONTHLY;BYDAY=-1TH;COUNT=9'],
    ['20261231', 'FREQ=MONTHLY;BYDAY=5TH;COUNT=7'],
    ['20270509', 'FREQ=YEARLY;BYMONTH=5;BYDAY=2SU'],
    ['20261130', 'FREQ=MONTHLY;BYMONTHDAY=30;COUNT=6'],
    ['20261224', 'FREQ=YEARLY;BYMONTH=12;BYMONTHDAY=24'],
    ['20280229', 'FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=29'],
    ['20270228', 'FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1'],
  ])('reads from %s: %s, like an independent reader', (start, rule) => {
    const { event } = one(`DTSTART;VALUE=DATE:${start}`, `RRULE:${rule}`);
    const iterator = ICAL.Recur.fromString(rule).iterator(
      ICAL.Time.fromDateString(start.replace(/(....)(..)(..)/, '$1-$2-$3')),
    );
    const expected: number[] = [];
    const last = Date.parse('2039-01-01');
    for (let next = iterator.next(); next && expected.length < 15; next = iterator.next()) {
      const time = Date.parse(next.toString());
      if (time > last) break;
      expected.push(time);
    }
    expect(expected.length).toBeGreaterThan(2);
    expect(starts(event)).toEqual(expected);
  });

  it.each([
    'FREQ=HOURLY',
    'FREQ=MONTHLY;BYDAY=2MO',
    'FREQ=MONTHLY;BYDAY=TH;BYSETPOS=1',
    'FREQ=MONTHLY;BYDAY=TH',
    'FREQ=MONTHLY;BYDAY=4TH;BYSETPOS=1',
    'FREQ=MONTHLY;BYDAY=MO,TH;BYSETPOS=4',
    'FREQ=MONTHLY;BYDAY=-2TH',
    'FREQ=MONTHLY;BYSETPOS=4',
    'FREQ=YEARLY;BYDAY=4TH',
    'FREQ=MONTHLY;BYMONTHDAY=1,24',
    'FREQ=WEEKLY;BYDAY=MO',
    'FREQ=YEARLY;BYMONTHDAY=24',
    'FREQ=YEARLY;BYMONTH=1,12',
    'FREQ=YEARLY;BYWEEKNO=52',
    'RSCALE=CHINESE;FREQ=YEARLY',
    'FREQ=DAILY;COUNT=2;UNTIL=20270101T000000Z',
    'FREQ=DAILY;INTERVAL=0',
    'FREQ=DAILY;COUNT=99999',
    'nonsense',
  ])('rejects instead of guessing: %s', (rule) => {
    expect(reason('DTSTART:20261224T100000Z', `RRULE:${rule}`)).toBe('recurrence');
  });
  it('rejects extra dates', () => {
    expect(reason('DTSTART:20261224T100000Z', 'RDATE:20261226T100000Z')).toBe('recurrence');
  });

  it.each([
    ['20270103T083000Z', '2027-01-03'],
    ['20270103T082959Z', '2027-01-02'],
    ['20270103', '2027-01-03'],
  ])('ends with the last start up to %s', (until, expected) => {
    const start = 'DTSTART;TZID=Europe/Berlin:20261224T093000';
    const { event } = one(start, `RRULE:FREQ=DAILY;UNTIL=${until}`);
    expect(event.recurrence?.end).toEqual({ until: expected });
  });

  it('takes out exceptions and adds changed occurrences', () => {
    const start = 'DTSTART;TZID=Europe/Berlin:20261224T093000';
    const { events, skipped } = read(
      file(
        ...vevent('RECURRENCE-ID:20261231T083000Z', 'DTSTART:20261231T120000Z').map((line) =>
          line === 'SUMMARY:Test' ? 'SUMMARY:Later' : line,
        ),
        ...vevent(
          start,
          'RRULE:FREQ=WEEKLY',
          'EXDATE;TZID=Europe/Berlin:20270107T093000,20270114T093000',
          'EXDATE:20270121T083000Z',
          'EXDATE:20270122T083000Z',
        ),
        ...vevent('RECURRENCE-ID:20270128T083000Z', 'DTSTART:20270128T083000Z', 'STATUS:CANCELLED'),
      ),
    );
    expect(skipped).toEqual([]);
    const [main, change] = events;
    expect(events).toHaveLength(2);
    expect(main?.event.recurrence?.removed).toEqual([1, 2, 3, 4, 5]);
    // 22 January is no date of the series.
    expect(main?.lost).toEqual(['EXDATE']);
    expect(change?.event).toMatchObject({ title: 'Later', time: { start: '13:00' } });
    expect(change?.event.id).not.toBe(main?.event.id);
  });

  it('uses the latest version of an event that appears twice', () => {
    const version = (n: number, date: string) =>
      vevent(`SEQUENCE:${n}`, `DTSTART;VALUE=DATE:${date}`);
    const { events } = read(file(...version(2, '20261226'), ...version(1, '20261225')));
    expect(events.map(({ event }) => event.startDate)).toEqual(['2026-12-26']);
  });

  it('uses the latest version of a changed occurrence that appears twice', () => {
    const version = (n: number, time: string) =>
      vevent(`SEQUENCE:${n}`, 'RECURRENCE-ID:20261231T083000Z', `DTSTART:20261231T${time}00Z`);
    const main = vevent('DTSTART:20261224T083000Z', 'RRULE:FREQ=WEEKLY');
    for (const versions of [
      [...version(2, '1400'), ...version(1, '1100')],
      [...version(1, '1100'), ...version(2, '1400')],
    ]) {
      const { events } = read(file(...main, ...versions));
      expect(events.map(({ event }) => event.time?.start)).toEqual(['08:30', '15:00']);
    }
  });
});

describe('files', () => {
  const good = file(...vevent('DTSTART:20261224T100000Z'));
  it.each([
    ['nothing', ''],
    ['a page', '<!DOCTYPE html><p>Sign in</p>'],
    ['JSON', '{"a":1}'],
    ['cut off', good.slice(0, -30)],
    ['wrongly nested', good.replace('END:VEVENT', 'END:VALARM')],
    ['the old format', good.replace('VERSION:2.0', 'VERSION:1.0')],
    ['only an event', vevent('DTSTART:20261224T100000Z').join('\n')],
  ])('rejects: %s', (_, text) => {
    expect(readCalendar(text, options)).toEqual({ problem: 'not-a-calendar' });
  });

  it('leaves out only the event whose end is beyond the supported range', () => {
    const start = 'DTSTART:20261224T100000Z';
    const long = vevent(start, 'DURATION:P99999D').map((line) => line.replace('u1', 'u2'));
    const { events, skipped } = read(file(...vevent(start), ...long));
    expect(events).toHaveLength(1);
    expect(skipped).toEqual([{ title: 'Test', reason: 'date' }]);
  });

  it('adds nothing from a cancellation', () => {
    const start = 'DTSTART:20261224T100000Z';
    for (const lines of [[start], [start, 'STATUS:CONFIRMED'], [start, `RECURRENCE-ID:20261224`]]) {
      const { events, skipped } = read(file('METHOD:CANCEL', ...vevent(...lines)));
      expect(events).toEqual([]);
      expect(skipped).toEqual([{ title: 'Test', reason: 'cancelled' }]);
    }
  });

  it('counts tasks and reads several calendars in one file', () => {
    const second = file(
      'BEGIN:VTODO',
      'UID:t',
      'END:VTODO',
      ...vevent('DTSTART:20261225T100000Z').map((line) => line.replace('u1', 'u2')),
    );
    const { events, others } = read(`\ufeff${good}${second}`.replaceAll('\r\n', '\n'));
    expect([events.length, others]).toEqual([2, 1]);
  });

  it('reads a large file quickly and rejects one that is too large', () => {
    const many = (n: number) =>
      file(
        ...Array.from({ length: n }, (_, i) =>
          vevent('DTSTART;TZID=Asia/Tehran:20261224T100000', 'RRULE:FREQ=WEEKLY').map((line) =>
            line.replace('u1', `u${i}`),
          ),
        ).flat(),
      );
    const before = Date.now();
    expect(read(many(10_000)).events).toHaveLength(10_000);
    expect(Date.now() - before).toBeLessThan(10_000);
    expect(readCalendar(many(10_001), options)).toEqual({ problem: 'too-large' });
  });

  it('survives damaged files', () => {
    const text = write([
      event('2026-12-24', { reminders: [60], description: 'a, b' }),
      series('gregorian', [2026, 12, 24], 'weekly', { removed: [2] }, { id: 'e2' }),
    ]).text;
    // A fixed pseudo-random sequence, so that a failure can be repeated.
    let seed = 1;
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    const pieces = ['', ':', ';', '"', '\\', '\r\n', 'BEGIN:VEVENT\r\n', '-', '9', 'Z', '\u0000'];
    for (let i = 0; i < 3000; i += 1) {
      const at = random(text.length);
      const damaged =
        text.slice(0, at) + pieces[random(pieces.length)] + text.slice(at + random(4));
      // Anything but a result or a problem would be thrown here.
      const result = readCalendar(damaged, options);
      if ('calendar' in result) {
        planImport(engine, { events: [], categories: [] }, result.calendar, () => 'c');
      }
    }
  });
});

describe('import', () => {
  const none: PersonalData = { events: [], categories: [] };
  const plan = (current: PersonalData, text: string) => {
    let id = 0;
    return planImport(engine, current, read(text), () => `new-${(id += 1)}`);
  };
  const berlin = { start: '09:30', end: '10:15', zone: 'Europe/Berlin' };
  const exported = [
    event('2026-12-24', { reminders: [900, -540], description: 'a\nb', location: 'Köln; 5' }),
    event('2026-12-24', { id: 'e7', title: 'a\u2028b', description: 'c\\\u2029d' }),
    event('2026-12-24', { id: 'e2', endDate: '2026-12-25', time: berlin, reminders: [10] }),
    series('gregorian', [2027, 1, 31], 'monthly', { removed: [1, 4] }, { id: 'e3', time: berlin }),
    series('gregorian', [2028, 2, 29], 'yearly', { end: { count: 3 } }, { id: 'e4' }),
    series('gregorian', [2028, 2, 29], 'yearly', { missingDay: 'skip' }, { id: 'e5' }),
    series(
      'gregorian',
      [2026, 12, 24],
      'weekly',
      { interval: 2, week: { days: [1, 4], start: 6 }, end: { until: '2027-03-01' } },
      { id: 'e6', time: { ...berlin, zone: 'Asia/Tehran' } },
    ),
  ];

  it('gives back exactly what was exported', () => {
    const { change, added } = plan(none, write(exported).text);
    expect(change.events?.put).toEqual(exported);
    expect(added).toBe(exported.length);
  });

  it('changes nothing if the file is imported again', () => {
    const solar = series('solar-hijri', [1405, 10, 3], 'yearly', {}, { id: 's' });
    const data = { events: [...exported, solar], categories: [] };
    const { change, added, changed, kept } = plan(data, write(data.events).text);
    expect([added, changed]).toEqual([0, 0]);
    expect(kept).toBeGreaterThan(exported.length);
    expect(change.events?.put).toEqual([]);
  });

  it('updates an event unless it was edited here later', () => {
    const [mine] = exported;
    const updatedAt = '2026-06-01T00:00:00.000Z';
    const text = write([{ ...mine!, title: 'Changed', updatedAt }]).text;
    const { change, changed } = plan({ events: [mine!], categories: [] }, text);
    expect(changed).toBe(1);
    expect(change.events?.put?.[0]).toMatchObject({ title: 'Changed', id: 'e1' });
    const edited = { ...mine!, updatedAt: '2026-07-01T00:00:00.000Z' };
    expect(plan({ events: [edited], categories: [] }, text)).toMatchObject({ changed: 0, kept: 1 });
  });

  const without = (...lines: string[]) =>
    file('BEGIN:VEVENT', 'UID:u1', 'DTSTART:20261224T100000Z', ...lines, 'END:VEVENT');

  it('keeps what was edited here if the file has no dates of change', () => {
    const first = plan(none, without('SUMMARY:A')).change.events!.put![0]!;
    const own = (e: PersonalEvent) => ({ events: [e], categories: [] });
    expect(plan(own(first), without('SUMMARY:A'))).toMatchObject({ changed: 0, kept: 1 });
    // Nobody edited it here, so a new version of the file counts, also a second time.
    const later = Date.parse('2026-12-25T00:00:00Z');
    const result = readCalendar(without('SUMMARY:B'), { ...options, now: later });
    if ('problem' in result) throw new Error(result.problem);
    const second = planImport(engine, own(first), result.calendar, () => '').change.events!
      .put![0]!;
    expect(second.title).toBe('B');
    expect(plan(own(second), without('SUMMARY:C'))).toMatchObject({ changed: 1 });
    const edited = { ...first, title: 'Mine', updatedAt: '2026-12-24T13:00:00.000Z' };
    expect(plan(own(edited), without('SUMMARY:B'))).toMatchObject({ changed: 0, kept: 1 });
  });

  it('moves an occurrence of a series that is already here', () => {
    const start = 'DTSTART:20261224T100000Z';
    const weekly = vevent(start, 'RRULE:FREQ=WEEKLY');
    const moved = vevent('RECURRENCE-ID:20261231T100000Z', 'DTSTART:20261231T150000Z').map((line) =>
      line.replace('DTSTAMP:20261201', 'DTSTAMP:20261210'),
    );
    const [series] = plan(none, file(...weekly)).change.events!.put!;
    const next = plan({ events: [series!], categories: [] }, file(...weekly, ...moved));
    expect(next).toMatchObject({ added: 1, changed: 1 });
    expect(next.change.events?.put?.[0]?.recurrence?.removed).toEqual([1]);

    // A series that was edited here later stays, so the moved occurrence must not be added to it.
    const edited = { ...series!, title: 'Mine', updatedAt: '2026-12-20T00:00:00.000Z' };
    const kept = plan({ events: [edited], categories: [] }, file(...weekly, ...moved));
    expect(kept).toMatchObject({ added: 0, changed: 0, kept: 2 });
  });

  it('uses categories of the same name and creates missing ones once', () => {
    const text = write(
      [
        event('2026-12-24', { categoryId: 'a' }),
        event('2026-12-24', { id: 'e2', categoryId: 'b' }),
        event('2026-12-24', { id: 'e3', categoryId: 'b' }),
      ],
      [
        { id: 'a', name: 'Family', color: 'green' },
        { id: 'b', name: 'Work', color: 'blue' },
      ],
    ).text;
    const own = { id: 'x', name: 'family', color: 'pink' } as const;
    const { change } = plan({ events: [], categories: [own] }, text);
    expect(change.events?.put?.map((e) => e.categoryId)).toEqual(['x', 'new-1', 'new-1']);
    expect(change.categories?.put).toEqual([{ id: 'new-1', name: 'Work', color: 'green' }]);
  });
});
