import { checkEvent, type PersonalEvent } from '@rojan/event-engine';
import type { Locale } from '@rojan/localization';
import brand from '../../../../config/brand.json';
import { engine } from '../calendar';

/** Messengers cut longer addresses, or do not make them a link. */
export const MOST = 2000;
/** Far more than Rojan writes, but a limit for what others do. */
const MOST_READ = 50_000;
const VERSION = 1;

/** For data behind the "#". */
export const encode = (value: unknown): string => {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const text = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  return btoa(text).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
};
/** @throws if it was cut off or is not a link of Rojan. */
export const decode = (data: string): unknown => {
  if (data.length > MOST_READ) throw new RangeError('Too long');
  const text = atob(data.replaceAll('-', '+').replaceAll('_', '/'));
  const bytes = Uint8Array.from(text, (char) => char.charCodeAt(0));
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
};

/** What another person needs. Category, group and reminders are only for the own calendar. */
function short(event: PersonalEvent) {
  const { title, startDate, endDate, time, recurrence, person, location, description } = event;
  return {
    v: VERSION,
    t: title,
    s: startDate,
    ...(endDate === startDate ? {} : { e: endDate }),
    ...(time ? { h: [time.start, time.end, time.zone] } : {}),
    ...(recurrence ? { r: recurrence } : {}),
    ...(person ? { p: { kind: person.kind, yearKnown: person.yearKnown } } : {}),
    ...(location ? { l: location } : {}),
    // Notes about a person are often not meant for others, such as ideas for a present.
    ...(description && !person ? { d: description } : {}),
  };
}

/** What is behind the "#" is not sent to the website by browsers. */
export const addressOf = (data: object, locale: Locale): string =>
  `${brand.url}/${locale}/event/#${encode(data)}`;

export interface SharedLink {
  readonly url: string;
  /** Texts that were too long for a link. */
  readonly without: readonly ('description' | 'location')[];
}

/** Leaves out the longest texts if the address would be too long. */
export function linkTo(event: PersonalEvent, locale: Locale): SharedLink {
  const { l, d, ...needed } = short(event);
  const address = (data: object) => addressOf(data, locale);
  const description = d === undefined ? {} : { d };
  const place = l === undefined ? {} : { l };
  const variants = [
    { data: { ...needed, ...place, ...description }, without: [] },
    { data: { ...needed, ...place }, without: ['description'] as const },
    {
      data: needed,
      without: d === undefined ? (['location'] as const) : (['location', 'description'] as const),
    },
  ];
  const found = variants.find(({ data }) => address(data).length <= MOST) ?? variants[2]!;
  return { url: address(found.data), without: found.without };
}

/** Reads what is behind the "#". It can come from anybody, so it is checked like a file. */
export function readShared(data: string, id: string, now: string): PersonalEvent | undefined {
  try {
    const { v, t, s, e = s, h, r, p, l, d } = decode(data) as Record<string, unknown>;
    if (v !== VERSION) return undefined;
    const [start, end, zone] = Array.isArray(h) ? (h as unknown[]) : [];
    const found = checkEvent(engine, {
      id,
      title: t,
      startDate: s,
      endDate: e,
      ...(h === undefined ? {} : { time: { start, end, zone } }),
      recurrence: r,
      person: p,
      location: l,
      description: d,
      createdAt: now,
      updatedAt: now,
    });
    return 'value' in found ? found.value : undefined;
  } catch {
    // Cut off, or not a link of Rojan.
    return undefined;
  }
}

/** Whether two events say the same to another person. */
export const sameEvent = (a: PersonalEvent, b: PersonalEvent): boolean =>
  JSON.stringify(short(a)) === JSON.stringify(short(b));

/** The part with the event or the tasks, from an address that somebody has pasted. */
export function dataIn(address: string): string | undefined {
  return /\/event\/?#([\w-]+)/.exec(address)?.[1];
}

/** The address that leads to the same data on the website. */
export const addressIn = (data: string, locale: Locale): string =>
  `${brand.url}/${locale}/event/#${data}`;
