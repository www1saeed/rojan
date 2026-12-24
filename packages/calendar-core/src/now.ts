import type { CalendarDate } from './types';

/**
 * The gregorian calendar day at an instant in a time zone. This is the only place where an instant
 * becomes a calendar day. Without a time zone, the zone of the device applies.
 */
export function civilDateAt(instant: Date, timeZone?: string): CalendarDate {
  const parts = new Intl.DateTimeFormat('en-u-ca-gregory-nu-latn', {
    ...(timeZone === undefined ? {} : { timeZone }),
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(instant);
  const part = (type: string): number => Number(parts.find((p) => p.type === type)?.value);
  return { calendar: 'gregorian', year: part('year'), month: part('month'), day: part('day') };
}
