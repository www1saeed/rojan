import type { DayNumber } from '@rojan/calendar-core';
import { civilDateAt } from '@rojan/calendar-core';
import { newYearMoment } from '@rojan/calendar-data';
import { checkEvent, dayToIso, type PersonalEvent } from '@rojan/event-engine';
import type { Locale } from '@rojan/localization';
import { engine } from '../calendar';

export const IRAN = 'Asia/Tehran';
export const DAY = 86_400_000;
/** The festival ends with the thirteenth day, on which people go outdoors. */
const FESTIVAL_DAYS = 13;

export interface Nowruz {
  readonly year: number;
  /** The moment at which the year begins, in milliseconds since 1970. */
  readonly time: number;
  /** The official calendar that announced it to the second; otherwise it is calculated. */
  readonly sourceId?: string;
  /** 1 Farvardin. */
  readonly day: DayNumber;
}

export const nowruzOf = (year: number): Nowruz => ({
  year,
  ...newYearMoment(year),
  day: engine.toDayNumber({ calendar: 'solar-hijri', year, month: 1, day: 1 }),
});

/** The evening before the last Wednesday of the old year, on which people jump over fires. */
export const eveningOfFires = (firstDay: DayNumber): DayNumber =>
  firstDay - 2 - ((engine.weekday(firstDay - 1) + 4) % 7);

/** The festival that is on, or else the next one. */
export function nowruzAt(now: number): Nowruz & { readonly begun: boolean } {
  const year = new Date(now).getUTCFullYear() - 621;
  const current = nowruzOf(year);
  const found = now < current.time + FESTIVAL_DAYS * DAY ? current : nowruzOf(year + 1);
  return { ...found, begun: now >= found.time };
}

/** From when on people prepare for the festival. */
const DAYS_BEFORE = 30;

/**
 * Which notice belongs on the start page, if any. Whoever hides the countdown may still like the
 * greeting, so each has a name of its own.
 */
export function noticeAt(now: number): string | undefined {
  const { year, time, begun } = nowruzAt(now);
  if (begun) return `${year}-greeting`;
  return time - now <= DAYS_BEFORE * DAY ? `${year}-countdown` : undefined;
}

export interface Remaining {
  readonly days: number;
  readonly hours: number;
  readonly minutes: number;
  readonly seconds: number;
}

export function remaining(now: number, time: number): Remaining {
  const seconds = Math.max(0, Math.ceil((time - now) / 1000));
  return {
    days: Math.floor(seconds / 86_400),
    hours: Math.floor(seconds / 3600) % 24,
    minutes: Math.floor(seconds / 60) % 60,
    seconds: seconds % 60,
  };
}

/** "day" or "days", as the number requires. */
export const unitName = (count: number, unit: keyof Remaining, locale: Locale): string =>
  new Intl.NumberFormat(locale, { style: 'unit', unit: unit.slice(0, -1), unitDisplay: 'long' })
    .formatToParts(count)
    .find(({ type }) => type === 'unit')!.value;

/** Day and time of a moment on the clocks of a time zone. */
export function localTime(time: number, zone: string) {
  const parts = new Intl.DateTimeFormat('en-u-nu-latn', {
    timeZone: zone,
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(time);
  return {
    day: engine.toDayNumber(civilDateAt(new Date(time), zone)),
    clock: parts.slice(0, 5),
    clockWithSeconds: parts,
  };
}

/** The moment as an event of the user, with a reminder ten minutes before and one at the moment. */
export function nowruzEvent({ year, time }: Nowruz, title: string, now: string): PersonalEvent {
  const { day, clock } = localTime(time, IRAN);
  const date = dayToIso(engine, day);
  const checked = checkEvent(engine, {
    id: `nowruz-${year}`,
    title,
    startDate: date,
    endDate: date,
    time: { start: clock, end: clock, zone: IRAN },
    reminders: [10, 0],
    createdAt: now,
    updatedAt: now,
  });
  if ('problem' in checked) throw new Error(`Nowruz ${year}: ${checked.problem}`);
  return checked.value;
}

export interface NamedPlace {
  readonly names: Record<Locale, string>;
  readonly zone: string;
}
const place = (fa: string, en: string, de: string, zone: string): NamedPlace => ({
  names: { fa, en, de },
  zone,
});
/** Where many people celebrate, from west to east. */
export const PLACES: readonly NamedPlace[] = [
  place('لس‌آنجلس', 'Los Angeles', 'Los Angeles', 'America/Los_Angeles'),
  place('تورنتو، نیویورک', 'Toronto, New York', 'Toronto, New York', 'America/New_York'),
  place('لندن', 'London', 'London', 'Europe/London'),
  place(
    'برلین، پاریس، استکهلم',
    'Berlin, Paris, Stockholm',
    'Berlin, Paris, Stockholm',
    'Europe/Berlin',
  ),
  place('اربیل، بغداد', 'Erbil, Baghdad', 'Erbil, Bagdad', 'Asia/Baghdad'),
  place('استانبول', 'Istanbul', 'Istanbul', 'Europe/Istanbul'),
  place('تهران', 'Tehran', 'Teheran', IRAN),
  place('باکو', 'Baku', 'Baku', 'Asia/Baku'),
  place('دبی', 'Dubai', 'Dubai', 'Asia/Dubai'),
  place('کابل، هرات', 'Kabul, Herat', 'Kabul, Herat', 'Asia/Kabul'),
  place('دوشنبه', 'Dushanbe', 'Duschanbe', 'Asia/Dushanbe'),
  place('تاشکند، سمرقند', 'Tashkent, Samarkand', 'Taschkent, Samarkand', 'Asia/Tashkent'),
  place('آلماتی', 'Almaty', 'Almaty', 'Asia/Almaty'),
  place('سیدنی، ملبورن', 'Sydney, Melbourne', 'Sydney, Melbourne', 'Australia/Sydney'),
];
