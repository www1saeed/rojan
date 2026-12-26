import type { PersonalEvent, Task } from '@rojan/event-engine';
import { describe, expect, it } from 'vitest';
import { engine, eventCalendar } from './calendar';
import { defaultSettings, type Settings } from './settings';
import { WIDGET_DAYS, widgetContent } from './widget';

const day = (month: number, date: number, year = 2026) =>
  engine.toDayNumber({ calendar: 'gregorian', year, month, day: date });
const TODAY = day(12, 24);
const event = (part: Partial<PersonalEvent>): PersonalEvent => ({
  id: 'a',
  title: 'تولد Mum',
  startDate: '2026-12-25',
  endDate: '2026-12-25',
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  ...part,
});
const content = (part: Partial<Settings>, events: PersonalEvent[] = [], today = TODAY) =>
  widgetContent(
    { ...defaultSettings('en'), timeZone: 'Asia/Tehran', ...part },
    (first, last) => eventCalendar.between(first, last),
    events,
    today,
  );

describe('widget', () => {
  it('has finished texts for each day, starting yesterday', () => {
    const { first, days, rtl } = content({});
    expect(first).toBe('2026-12-23');
    expect(days).toHaveLength(WIDGET_DAYS + 2);
    expect(rtl).toBe(false);
    expect(days[1]).toMatchObject({
      weekday: 'Thursday',
      date: '24 December 2026',
      others: '\u20683 Dey 1405\u2069 · \u206814 Rajab 1448\u2069',
      red: false,
    });
    expect(days[0]!.red).toBe(true);
    expect(days[0]!.occasions).toMatch(/^Birth of Imam Ali/);
  });

  it('follows language, digits and chosen calendars', () => {
    const { days, rtl } = content({ ...defaultSettings('fa'), secondary: ['gregorian'] });
    expect(rtl).toBe(true);
    expect(days[1]).toMatchObject({ date: '۳ دی ۱۴۰۵', others: '\u206824 دسامبر 2026\u2069' });
  });

  it('marks lunar dates that are not official', () => {
    const { days } = content({}, [], day(6, 1, 2030));
    expect(days[1]!.others).toMatch(/\(Calculated\)/);
  });

  it('contains prayer times only on request and with a place', () => {
    const prayerPlace = {
      names: { fa: 'تهران', en: 'Tehran', de: 'Teheran' },
      latitude: 35.69,
      longitude: 51.42,
      zone: 'Asia/Tehran',
    };
    expect(content({ prayerPlace }).days[1]).not.toHaveProperty('prayers');
    expect(content({ widgetPrayer: true }).days[1]).not.toHaveProperty('prayers');
    const { days } = content({ prayerPlace, widgetPrayer: true });
    const { prayers } = days[1]!;
    expect(prayers).toHaveLength(6);
    expect(prayers![2]!.text).toMatch(/^Dhuhr\u00a01[12]:\d\d$/);
    expect(prayers!.map(({ at }) => at)).toEqual(
      prayers!.map(({ at }) => at).sort((a, b) => a - b),
    );
    // Others can see the home screen, so it does not say where.
    expect(JSON.stringify(days)).not.toContain('Tehran');
  });

  it('contains events only on request', () => {
    expect(content({}, [event({})]).events).toEqual([]);
    expect(JSON.stringify(content({}, [event({})]))).not.toContain('Mum');
  });

  it('knows when events end', () => {
    const { events } = content({ widgetEvent: true }, [
      event({}),
      event({ id: 'b', time: { start: '10:00', end: '11:30', zone: 'Asia/Tehran' } }),
      event({ id: 'c', startDate: '2026-12-01', endDate: '2026-12-02' }),
    ]);
    expect(events).toHaveLength(2);
    expect(events.find(({ time }) => time === '')).toEqual({
      day: '2026-12-25',
      date: '25 December',
      time: '',
      title: '\u2068تولد Mum\u2069',
      until: Date.parse('2026-12-26T00:00:00+03:30'),
    });
    expect(events.find(({ time }) => time === '10:00')!.until).toBe(
      Date.parse('2026-12-25T11:30:00+03:30'),
    );
  });

  it('does not prepare every occurrence of a frequent event', () => {
    const daily = event({
      recurrence: {
        frequency: 'daily',
        interval: 1,
        calendar: 'gregorian',
        anchor: { year: 2026, month: 12, day: 25 },
        missingDay: 'last-valid-day',
        removed: [],
      },
    });
    const result = content({ widgetEvent: true }, [daily]);
    expect(result.events).toHaveLength(100);
    expect(result).toMatchObject({ moreEvents: true, eventZone: 'Asia/Tehran' });
    expect(content({ widgetEvent: true }, [event({})]).moreEvents).toBe(false);
  });

  it('has whole months, with holidays and, on request, days with events', () => {
    const own = [event({ startDate: '2026-12-25', endDate: '2026-12-26' })];
    const { months, weekdays } = content({ widgetEvent: true, weekStart: 1 }, own);
    expect(weekdays).toHaveLength(7);
    expect(months.length).toBeGreaterThanOrEqual(13);
    // 1 December 2026 is a Tuesday.
    expect(months[0]).toMatchObject({ title: 'December 2026', first: '2026-12-01', offset: 1 });
    expect(months[0]!.others).toContain('Azar – Dey 1405');
    expect(months[0]!.numbers).toHaveLength(31);
    // 24 December is 3 Dey.
    expect(months[0]!.small[23]).toBe('3');
    expect(months[0]!.red).toEqual(expect.arrayContaining([5, 12, 19, 22, 26]));
    expect(months[0]!.dots).toEqual([24, 25]);
    expect(months[1]!.first).toBe('2027-01-01');
    expect(content({}, own).months[0]!.dots).toEqual([]);
    const persian = content(defaultSettings('fa')).months[0]!;
    expect(persian).toMatchObject({ first: '2026-12-22', numbers: expect.arrayContaining(['۱']) });
  });

  it('is ready quickly, also with many events', () => {
    const many = Array.from({ length: 1000 }, (_, i) => event({ id: `e${i}` }));
    const start = performance.now();
    content({ widgetEvent: true }, many);
    expect(performance.now() - start).toBeLessThan(1500);
  });

  it('ends with the range of the calendars', () => {
    const last = engine.toDayNumber({ calendar: 'solar-hijri', year: 1500, month: 12, day: 1 });
    expect(content({}, [], last).days.length).toBeLessThan(40);
  });

  it('has the open tasks, repeating ones with their coming days', () => {
    const times = { createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z' };
    const recurrence = {
      frequency: 'weekly',
      interval: 1,
      calendar: 'gregorian',
      anchor: { year: 2026, month: 12, day: 3 },
      missingDay: 'last-valid-day',
      removed: [],
    } as const;
    const tasks: Task[] = [
      { id: 'r', title: 'Trash', due: '2026-12-03', recurrence, ...times },
      {
        id: 'l',
        title: 'Call',
        due: '2026-12-23',
        // Already the next day in Tehran.
        time: { at: '17:00', zone: 'America/New_York' },
        ...times,
      },
      { id: 'n', title: 'Some day', ...times },
      { id: 'd', title: 'Done', due: '2026-12-24', doneAt: times.createdAt, ...times },
    ];
    const settings: Settings = { ...defaultSettings('en'), timeZone: 'Asia/Tehran' };
    const { items } = widgetContent(settings, () => [], [], TODAY, tasks).tasks;
    expect(items.map(({ id }) => id)).toEqual(['r', 'l']);
    // The open one, and not the ones that were missed since.
    expect(items[0]!.days.slice(0, 3).map(({ day }) => day)).toEqual([
      '2026-12-03',
      '2026-12-24',
      '2026-12-31',
    ]);
    expect(items[1]!.days).toEqual([
      { day: '2026-12-23', on: '2026-12-24', date: expect.any(String) as string, time: '01:30' },
    ]);
  });
});
