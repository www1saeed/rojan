import type { Weekday } from '@rojan/calendar-core';
import { dayToIso, type MissingDayPolicy } from '@rojan/event-engine';
import { inZone, readMoment, Skipped, type Moment, type ReadContext } from './moment';
import type { Property } from './parse';

const WEEKDAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const KNOWN = new Set([
  'FREQ',
  'INTERVAL',
  'COUNT',
  'UNTIL',
  'WKST',
  'BYDAY',
  'BYMONTH',
  'BYMONTHDAY',
  'RSCALE',
  'SKIP',
]);

const unsupported = (): never => {
  throw new Skipped('recurrence');
};
const weekday = (name: string): Weekday => {
  const index = WEEKDAYS.indexOf(name);
  return index < 0 ? unsupported() : (index as Weekday);
};
const integer = (text: string): number => (/^\d{1,6}$/.test(text) ? Number(text) : unsupported());

/**
 * Turns a rule into a recurrence, or rejects it. Nothing is approximated: a rule with a part that
 * Rojan cannot repeat exactly is rejected as a whole. The result still has to pass checkEvent.
 */
export function readRule(context: ReadContext, property: Property, start: Moment): unknown {
  const { engine } = context;
  const parts = new Map<string, string>();
  for (const part of property.value.trim().toUpperCase().split(';')) {
    if (part === '') continue;
    const [key = '', value = ''] = part.split('=');
    if (!KNOWN.has(key) || value === '' || parts.has(key)) unsupported();
    parts.set(key, value);
  }
  if ((parts.get('RSCALE') ?? 'GREGORIAN') !== 'GREGORIAN') unsupported();
  const skip = parts.get('SKIP') ?? 'OMIT';
  const missing: MissingDayPolicy =
    skip === 'OMIT'
      ? 'skip'
      : skip === 'BACKWARD'
        ? 'last-valid-day'
        : skip === 'FORWARD'
          ? 'next-valid-day'
          : unsupported();

  const anchor = engine.fromDayNumber(start.day, 'gregorian');
  const { year, month } = anchor;
  let { day } = anchor;
  const interval = integer(parts.get('INTERVAL') ?? '1');
  const byDay = parts.get('BYDAY')?.split(',').map(weekday);
  const byMonth = parts.get('BYMONTH');
  const byMonthDay = parts.get('BYMONTHDAY');
  const startWeekday = engine.weekday(start.day);

  let frequency = parts.get('FREQ')?.toLowerCase();
  let week: unknown;
  // 28 days exist in every month, so the policy makes no difference there.
  let missingDay: MissingDayPolicy = 'last-valid-day';
  if (frequency === 'daily' || frequency === 'weekly') {
    if (byMonth || byMonthDay) unsupported();
    if (byDay) {
      if (frequency === 'daily' && interval !== 1) unsupported();
      if (!byDay.includes(startWeekday)) unsupported();
      frequency = 'weekly';
      week = { days: [...new Set(byDay)], start: weekday(parts.get('WKST') ?? 'MO') };
    }
  } else if (frequency === 'monthly' || frequency === 'yearly') {
    if (byDay) unsupported();
    // In a yearly rule, BYMONTHDAY alone would mean every month.
    if (byMonth ? frequency === 'monthly' || byMonth !== String(month) : false) unsupported();
    if (byMonthDay && frequency === 'yearly' && !byMonth) unsupported();
    if (byMonthDay === '-1') {
      if (day !== engine.monthLength('gregorian', year, month)) unsupported();
      // The last day of every month, which is the 31st where it exists.
      if (frequency === 'monthly') day = 31;
      else if (month === 2) day = 29;
    } else {
      if (byMonthDay && byMonthDay !== String(day)) unsupported();
      if (day > 28 && (frequency === 'monthly' || month === 2)) missingDay = missing;
    }
  } else {
    unsupported();
  }

  const count = parts.get('COUNT');
  const until = parts.get('UNTIL');
  if (count && until) unsupported();
  let end: unknown;
  if (count) end = { count: integer(count) };
  if (until) {
    const zone = start.zone;
    const limit = readMoment(zone ? { ...context, zone } : context, property, until);
    const local = zone ? inZone(limit, zone) : limit;
    // The last start is on the day before if that day's start is after the limit.
    const late = start.time && local.time && start.time > local.time;
    end = { until: dayToIso(engine, late ? local.day - 1 : local.day) };
  }
  return {
    frequency,
    interval,
    calendar: 'gregorian',
    anchor: { year, month, day },
    missingDay,
    ...(week ? { week } : {}),
    ...(end ? { end } : {}),
    removed: [],
  };
}
