import type { PersonalEvent } from '@rojan/event-engine';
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

  it('ends with the range of the calendars', () => {
    const last = engine.toDayNumber({ calendar: 'solar-hijri', year: 1500, month: 12, day: 1 });
    expect(content({}, [], last).days.length).toBeLessThan(40);
  });
});
