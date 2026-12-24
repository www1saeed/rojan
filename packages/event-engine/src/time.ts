import type { CalendarEngine, DayNumber } from '@rojan/calendar-core';
import type { ClockTime, IsoDate } from './types';

const MINUTE = 60_000;
const DAY = 86_400_000;
const UNIX_EPOCH_DAY = 2440588;

/** @throws InvalidDateError, UnsupportedDateError */
export function isoToDay(engine: CalendarEngine, iso: IsoDate): DayNumber {
  const [year = NaN, month = NaN, day = NaN] = iso.split('-').map(Number);
  return engine.toDayNumber({ calendar: 'gregorian', year, month, day });
}

export function dayToIso(engine: CalendarEngine, dayNumber: DayNumber): IsoDate {
  const { year, month, day } = engine.fromDayNumber(dayNumber, 'gregorian');
  return [year, ...[month, day].map((n) => String(n).padStart(2, '0'))].join('-');
}

const formats = new Map<string, Intl.DateTimeFormat>();
function format(zone: string): Intl.DateTimeFormat {
  let found = formats.get(zone);
  if (!found) {
    found = new Intl.DateTimeFormat('en-u-ca-gregory-nu-latn', {
      timeZone: zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    });
    formats.set(zone, found);
  }
  return found;
}

export function isTimeZone(zone: string): boolean {
  try {
    format(zone);
    return true;
  } catch {
    return false;
  }
}

/** Wall-clock reading in a zone, written as if it were UTC. */
function wallClock(instant: number, zone: string): number {
  const parts = format(zone).formatToParts(instant);
  const part = (type: string): number => Number(parts.find((p) => p.type === type)?.value);
  return Date.UTC(
    part('year'),
    part('month') - 1,
    part('day'),
    part('hour'),
    part('minute'),
    part('second'),
  );
}

/** Difference between wall-clock time and UTC in milliseconds. */
export const offsetAt = (instant: number, zone: string): number => {
  const seconds = Math.floor(instant / 1000) * 1000;
  return wallClock(seconds, zone) - seconds;
};

/**
 * The instant of a wall-clock time. If clocks go back and the time occurs twice, the first one
 * counts. If clocks go forward and the time does not exist, it moves by the length of the gap.
 */
export function toInstant(day: DayNumber, time: ClockTime, zone: string): number {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  const wall = (day - UNIX_EPOCH_DAY) * DAY + (hours * 60 + minutes) * MINUTE;
  const before = offsetAt(wall - DAY, zone);
  const after = offsetAt(wall + DAY, zone);
  const matches = [before, after]
    .map((o) => ({ instant: wall - o, o }))
    .filter(({ instant, o }) => offsetAt(instant, zone) === o)
    .map(({ instant }) => instant);
  return matches.length > 0 ? Math.min(...matches) : wall - before;
}

export function minutesToClock(minutes: number): ClockTime {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

export function fromInstant(instant: number, zone: string): { day: DayNumber; time: ClockTime } {
  const wall = wallClock(instant, zone);
  const day = Math.floor(wall / DAY);
  const minutes = Math.floor((wall - day * DAY) / MINUTE);
  return { day: day + UNIX_EPOCH_DAY, time: minutesToClock(minutes) };
}
