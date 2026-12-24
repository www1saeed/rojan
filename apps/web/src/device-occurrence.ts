import { dayToIso, fromInstant, type PersonalOccurrence } from '@rojan/event-engine';
import type { CSSProperties } from 'react';
import { engine } from './calendar';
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
export function toOccurrence(
  device: DeviceEvent,
  viewerZone: string,
  untitled: string,
): DeviceOccurrence {
  // Android keeps all-day events as whole days in UTC, with the end on the day after the last one.
  const start = device.allDay
    ? { day: Math.floor(device.begin / DAY) + UNIX_EPOCH_DAY, time: '00:00' }
    : fromInstant(device.begin, viewerZone);
  const end = device.allDay
    ? { day: Math.ceil(device.end / DAY) + UNIX_EPOCH_DAY, time: '00:00' }
    : fromInstant(Math.max(device.begin, device.end), viewerZone);
  const firstDay = start.day;
  // An event that ends at midnight does not touch the day that begins then.
  const lastDay = end.time === '00:00' && end.day > firstDay ? end.day - 1 : end.day;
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
