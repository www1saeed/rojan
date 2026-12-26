import { describe, expect, it } from 'vitest';
import { engine } from './calendar';
import {
  buildEvent,
  canLackDay,
  draftOf,
  monthDayOf,
  monthPositions,
  newDraft,
  withCalendar,
  withStart,
  readClock,
} from './event-draft';

const number = (n: number) => String(n);
const options = { calendar: 'solar-hijri', zone: 'Asia/Tehran', number, weekStart: 6 } as const;
const day = engine.toDayNumber({ calendar: 'solar-hijri', year: 1403, month: 12, day: 30 });
const build = { id: 'e', now: '2026-12-24T00:00:00.000Z' };
const draft = { ...newDraft(day, options), title: 'Party' };
const value = (checked: ReturnType<typeof buildEvent>) => {
  if ('problem' in checked) throw new Error(checked.problem);
  return checked.value;
};

describe('event form', () => {
  it('builds a single all-day event', () => {
    expect(value(buildEvent(draft, build))).toEqual({
      id: 'e',
      title: 'Party',
      startDate: '2025-03-20',
      endDate: '2025-03-20',
      createdAt: build.now,
      updatedAt: build.now,
    });
  });

  it('turns every kind of event into the same form and back', () => {
    const drafts = [
      draft,
      { ...draft, allDay: false, location: 'Tehran', description: 'Bring cake', categoryId: 'c' },
      { ...draft, reminders: [{ minutes: 10, days: 2, time: '18:30' }] },
      { ...draft, allDay: false, reminders: [{ minutes: 45, days: 0, time: '09:00' }] },
      { ...draft, frequency: 'yearly', missingDay: 'skip' } as const,
      { ...draft, frequency: 'yearly', monthDay: 'last' } as const,
      { ...draft, frequency: 'monthly', monthDay: 'nth' } as const,
      { ...draft, frequency: 'weekly', interval: '2', endKind: 'count', count: '5' } as const,
      { ...draft, frequency: 'weekly', otherWeekdays: [6, 1], weekStart: 1 } as const,
      {
        ...draft,
        frequency: 'monthly',
        endKind: 'until',
        until: { year: '1405', month: 1, day: '1' },
      } as const,
    ];
    for (const d of drafts) {
      const event = value(buildEvent(d, build));
      const again = draftOf(event, options);
      expect(value(buildEvent(again, { ...build, original: { event, draft: again } }))).toEqual(
        event,
      );
    }
  });

  it('keeps removed occurrences until the rule changes', () => {
    const event = value(buildEvent({ ...draft, frequency: 'yearly' }, build));
    const series = { ...event, recurrence: { ...event.recurrence!, removed: [2] } };
    const same = draftOf(series, options);
    const original = { event: series, draft: same };
    const renamed = value(buildEvent({ ...same, title: 'New' }, { ...build, original }));
    expect(renamed.recurrence).toEqual(series.recurrence);
    const changed = value(buildEvent({ ...same, interval: '2' }, { ...build, original }));
    expect(changed.recurrence?.removed).toEqual([]);
  });

  it('stores reminders relative to the start', () => {
    const reminders = [
      { minutes: 30, days: 1, time: '09:00' },
      { minutes: 5, days: 0, time: '08:15' },
    ];
    expect(value(buildEvent({ ...draft, reminders }, build)).reminders).toEqual([900, -495]);
    const timed = { ...draft, reminders, allDay: false };
    expect(value(buildEvent(timed, build)).reminders).toEqual([30, 5]);
    const empty = [{ minutes: 30, days: 1, time: '' }];
    expect(buildEvent({ ...draft, reminders: empty }, build)).toEqual({ problem: 'reminder' });
  });

  it('keeps removed occurrences if a weekday is unticked and ticked again', () => {
    const weekly = { ...draft, frequency: 'weekly', otherWeekdays: [1, 3] } as const;
    const event = value(buildEvent(weekly, build));
    const series = { ...event, recurrence: { ...event.recurrence!, removed: [2] } };
    const same = draftOf(series, options);
    const original = { event: series, draft: same };
    const again = value(buildEvent({ ...same, otherWeekdays: [3, 1] }, { ...build, original }));
    expect(again.recurrence).toEqual(series.recurrence);
    const fewer = value(buildEvent({ ...same, otherWeekdays: [3] }, { ...build, original }));
    expect(fewer.recurrence?.removed).toEqual([]);
  });

  it('always includes the weekday of the start', () => {
    const weekly = { ...draft, frequency: 'weekly', otherWeekdays: [1] } as const;
    // 30 Esfand 1403 is a Thursday.
    expect(value(buildEvent(weekly, build)).recurrence?.week).toEqual({ days: [1, 4], start: 6 });
    const { year, month } = draft.start;
    const monday = withStart(weekly, { year, month, day: '27' }, number);
    expect(value(buildEvent(monday, build)).recurrence?.week).toBeUndefined();
  });

  it('makes a single event from one occurrence', () => {
    const event = value(buildEvent({ ...draft, frequency: 'yearly' }, build));
    const single = value(buildEvent(draftOf(event, options, day + 364), { ...build, id: 'x' }));
    expect(single).toMatchObject({ id: 'x', startDate: '2026-03-19' });
    expect(single.recurrence).toBeUndefined();
  });

  it('moves the end with the start and converts both', () => {
    const long = { ...draft, end: { year: '1404', month: 1, day: '2' } };
    const moved = withStart(long, { year: '1404', month: 1, day: '10' }, number);
    expect(moved.end).toEqual({ year: '1404', month: 1, day: '12' });
    expect(withCalendar(moved, 'gregorian', day, number)).toMatchObject({
      start: { year: '2025', month: 3, day: '30' },
      end: { year: '2025', month: 4, day: '1' },
    });
  });

  it('names a day by its weekday, and moves on if it is not the last one any more', () => {
    const last = { ...draft, frequency: 'monthly', monthDay: 'last' } as const;
    // 30 Esfand 1403 is the fifth and last Thursday.
    expect(monthPositions(last)).toEqual({
      nth: { nth: 5, weekday: 4 },
      last: { nth: -1, weekday: 4 },
    });
    expect(canLackDay(last)).toBe(false);
    const moved = { ...last, start: { ...draft.start, day: '9' }, end: { ...draft.end, day: '9' } };
    expect(monthDayOf(moved)).toBe('nth');
    expect(value(buildEvent(moved, build)).recurrence?.position).toEqual({ nth: 2, weekday: 4 });
    expect(monthDayOf({ ...last, frequency: 'weekly' })).toBe('date');
  });

  it('asks about missing days only where it matters', () => {
    expect(canLackDay({ ...draft, frequency: 'yearly' })).toBe(true);
    expect(canLackDay({ ...draft, frequency: 'weekly' })).toBe(false);
  });

  it.each([
    ['yearly', 'gregorian', 2, '29', true],
    ['yearly', 'gregorian', 2, '28', false],
    ['yearly', 'gregorian', 1, '31', false],
    ['yearly', 'solar-hijri', 12, '۳۰', true],
    ['yearly', 'solar-hijri', 12, '۲۹', false],
    ['yearly', 'solar-hijri', 6, '31', false],
    ['yearly', 'lunar-hijri', 9, '30', true],
    ['yearly', 'lunar-hijri', 9, '29', false],
    ['monthly', 'gregorian', 1, '29', true],
    ['monthly', 'gregorian', 1, '28', false],
    ['monthly', 'solar-hijri', 1, '29', false],
    ['monthly', 'solar-hijri', 1, '30', true],
    ['monthly', 'lunar-hijri', 1, '30', true],
    ['yearly', 'gregorian', 2, '', false],
  ] as const)('%s, %s, month %i, day %s: %s', (frequency, calendar, month, day, expected) => {
    const start = { year: '', month, day };
    expect(canLackDay({ ...draft, frequency, calendar, start })).toBe(expected);
  });

  it.each([
    [{ title: ' ' }, 'title'],
    [{ start: { year: '1404', month: 12, day: '30' } }, 'date'],
    [{ end: { year: '1403', month: 12, day: '29' } }, 'end-before-start'],
    [{ allDay: false, startTime: '' }, 'time'],
    [{ frequency: 'daily', interval: 'x' }, 'interval'],
    [{ frequency: 'daily', endKind: 'count', count: '0' }, 'count'],
    [
      { frequency: 'daily', endKind: 'until', until: { year: '1402', month: 1, day: '1' } },
      'until',
    ],
  ] as const)('reports %j', (change, problem) => {
    expect(buildEvent({ ...draft, ...change }, build)).toEqual({ problem });
  });
});

describe('readClock', () => {
  it.each([
    ['9:05', '09:05'],
    ['0905', '09:05'],
    ['905', '09:05'],
    ['۱۴:۳۰', '14:30'],
    [' 23.59 ', '23:59'],
    ['00:00', '00:00'],
  ])('reads %s', (text, clock) => expect(readClock(text)).toBe(clock));
  it.each(['', '9', '24:00', '12:60', '1:5', 'noon', '12:3x'])('rejects "%s"', (text) =>
    expect(readClock(text)).toBe(''),
  );
});
