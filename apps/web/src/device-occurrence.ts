import { titlesOf } from './people/titles';
import { dayToIso, fromInstant, type PersonalOccurrence } from '@rojan/event-engine';
import type { CSSProperties } from 'react';
import { clampDay, engine, FIRST_DAY, LAST_DAY } from './calendar';
import type { DeviceEvent } from './platform/types';

/** An event of another app, such as Google Calendar. It is shown, but never stored by Rojan. */
export interface DeviceOccurrence extends PersonalOccurrence {
  readonly device: DeviceEvent;
}
export const isFromDevice = (occurrence: PersonalOccurrence): occurrence is DeviceOccurrence =>
  'device' in occurrence;

/** The colour of its calendar, in place of the one of a category. */
export const eventColor = (occurrence: PersonalOccurrence): CSSProperties | undefined =>
  isFromDevice(occurrence) ? ({ '--event': occurrence.device.color } as CSSProperties) : undefined;

export const DAY = 86_400_000;
export const UNIX_EPOCH_DAY = 2440588;

/** Some apps write years such as 9999 for "always"; Rojan calculates only within its range. */
const FIRST = (FIRST_DAY - UNIX_EPOCH_DAY) * DAY;
const LAST = (LAST_DAY + 1 - UNIX_EPOCH_DAY) * DAY;
export const isSupported = ({ begin, end }: DeviceEvent): boolean => begin < LAST && end >= FIRST;
const supported = (instant: number) => Math.min(Math.max(instant, FIRST), LAST);

export function toOccurrence(
  device: DeviceEvent,
  viewerZone: string,
  untitled: string,
): DeviceOccurrence {
  const begin = supported(device.begin);
  const finish = supported(device.end);
  // Android keeps all-day events as whole days in UTC, with the end on the day after the last one.
  const start = device.allDay
    ? { day: Math.floor(begin / DAY) + UNIX_EPOCH_DAY, time: '00:00' }
    : fromInstant(begin, viewerZone);
  const end = device.allDay
    ? { day: Math.ceil(finish / DAY) + UNIX_EPOCH_DAY, time: '00:00' }
    : fromInstant(Math.max(begin, finish), viewerZone);
  // In another zone, the first or last instant can be on the day beyond.
  const firstDay = clampDay(start.day);
  // An event that ends at midnight does not touch the day that begins then.
  const lastDay = clampDay(end.time === '00:00' && end.day > firstDay ? end.day - 1 : end.day);
  const stamp = new Date(0).toISOString();
  return {
    device,
    event: {
      id: `device-${device.eventId}-${device.begin}`,
      title: device.title || untitled,
      ...(device.location && { location: device.location }),
      startDate: dayToIso(engine, firstDay),
      endDate: dayToIso(engine, lastDay),
      createdAt: stamp,
      updatedAt: stamp,
    },
    step: 0,
    eventDay: firstDay,
    firstDay,
    lastDay,
    ...(!device.allDay && { time: { start: start.time, end: end.time } }),
  };
}

export const byTime = (a: PersonalOccurrence, b: PersonalOccurrence): number =>
  a.firstDay - b.firstDay ||
  (a.time?.start ?? '').localeCompare(b.time?.start ?? '') ||
  a.event.title.localeCompare(b.event.title);

/**
 * Leaves out copies of the user's own events. Another phone or a renewed account may have lost their
 * mark; then the title and the time tell.
 */
export function withoutCopies(
  own: readonly PersonalOccurrence[],
  others: readonly DeviceOccurrence[],
  ownIds: ReadonlySet<string>,
): readonly DeviceOccurrence[] {
  const look = (title: string, { firstDay, lastDay, time }: PersonalOccurrence) =>
    JSON.stringify([title.trim(), firstDay, lastDay, time?.start, time?.end]);
  const known = new Set(own.flatMap((o) => titlesOf(o.event).map((title) => look(title, o))));
  return others.filter(
    (other) => !ownIds.has(other.device.link) && !known.has(look(other.event.title, other)),
  );
}
