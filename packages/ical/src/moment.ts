import type { CalendarEngine, DayNumber } from '@rojan/calendar-core';
import { fromInstant, isoToDay, isTimeZone, toInstant, type ClockTime } from '@rojan/event-engine';
import type { Property } from './parse';
import { WINDOWS_ZONES } from './windows-zones';

export type SkipReason = 'cancelled' | 'date' | 'time-zone' | 'recurrence' | 'invalid';

/** An event that is left out as a whole, with the reason. */
export class Skipped extends Error {
  constructor(readonly reason: SkipReason) {
    super(reason);
  }
}

/** A day, or a wall-clock time in a zone. */
export interface Moment {
  readonly day: DayNumber;
  readonly time?: ClockTime;
  readonly zone?: string;
  /** The file names no zone, so the zone of the user was taken. */
  readonly floating?: true;
  /** Seconds were cut off. */
  readonly rounded?: true;
}

export interface ReadContext {
  readonly engine: CalendarEngine;
  /** Zone of the user. */
  readonly zone: string;
}

function resolveZone(id: string): string {
  if (isTimeZone(id)) return id;
  const windows = WINDOWS_ZONES[id];
  if (windows) return windows;
  // Some programs put a path in front, such as "/example.org/2024a/Europe/Berlin".
  const [, tail] = /\/([A-Z][A-Za-z_]+\/[A-Za-z_/+-]+)$/.exec(id) ?? [];
  if (tail && isTimeZone(tail)) return tail;
  throw new Skipped('time-zone');
}

const MOMENT = /^(\d{4})(\d\d)(\d\d)(?:T([01]\d|2[0-3])([0-5]\d)([0-5]\d|60)(Z?))?$/;

export function readMoment(
  { engine, zone }: ReadContext,
  { params }: Property,
  value: string,
): Moment {
  const match = MOMENT.exec(value.trim());
  if (!match) throw new Skipped('date');
  const [, year, month, date, hours, minutes, seconds, utc] = match;
  let day: DayNumber;
  try {
    day = isoToDay(engine, `${year}-${month}-${date}`);
  } catch {
    throw new Skipped('date');
  }
  if (hours === undefined) return { day };
  const zoneId = params.get('TZID');
  return {
    day,
    time: `${hours}:${minutes}`,
    zone: utc ? 'UTC' : zoneId ? resolveZone(zoneId) : zone,
    ...(utc || zoneId ? {} : { floating: true as const }),
    ...(seconds === '00' ? {} : { rounded: true as const }),
  };
}

/** The same instant in another zone. All-day values stay as they are. */
export function inZone(moment: Moment, zone: string): Moment {
  if (moment.time === undefined || moment.zone === zone) return moment;
  return {
    ...moment,
    ...fromInstant(toInstant(moment.day, moment.time, moment.zone!), zone),
    zone,
  };
}

/** A duration such as P1DT2H as whole days and minutes, with its sign. */
export function readDuration(
  value: string,
): { sign: 1 | -1; days: number; minutes: number } | undefined {
  const match =
    /^([+-]?)P(?:(\d{1,4})W)?(?:(\d{1,5})D)?(?:T(?:(\d{1,6})H)?(?:(\d{1,7})M)?(?:(\d{1,9})S)?)?$/.exec(
      value.trim(),
    );
  if (!match || !/\d/.test(value)) return undefined;
  const [weeks, days, hours, minutes, seconds] = match.slice(2).map((part) => Number(part ?? 0));
  if (seconds! % 60 !== 0) return undefined;
  return {
    sign: match[1] === '-' ? -1 : 1,
    days: weeks! * 7 + days!,
    minutes: hours! * 60 + minutes! + seconds! / 60,
  };
}
