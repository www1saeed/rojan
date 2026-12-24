import { offsetAt } from '@rojan/event-engine';
import { formatUtc } from './format';

const DAY = 86_400_000;
/** Shorter than any daylight saving time, so that no pair of changes is missed. */
const STEP = 7 * DAY;

const formatOffset = (offset: number): string => {
  const seconds = Math.abs(offset) / 1000;
  const parts = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60];
  if (seconds % 60) parts.push(seconds % 60);
  return (offset < 0 ? '-' : '+') + parts.map((n) => String(n).padStart(2, '0')).join('');
};

/**
 * Describes a time zone between two instants, as the format demands for every zone it names. All
 * changes between the same two offsets share one part and are listed one by one.
 */
export function timeZoneLines(zone: string, first: number, last: number): string[] {
  const changes = new Map<string, { from: number; to: number; starts: string[] }>();
  const begin = first - 366 * DAY;
  let offset = offsetAt(begin, zone);
  const initial = offset;
  for (let time = begin; time < last; time += STEP) {
    const next = offsetAt(time + STEP, zone);
    if (next === offset) continue;
    let [before, after] = [time, time + STEP];
    while (after - before > 1000) {
      const middle = Math.floor((before + after) / 2000) * 1000;
      if (offsetAt(middle, zone) === offset) before = middle;
      else after = middle;
    }
    const key = `${offset}/${next}`;
    const change = changes.get(key) ?? { from: offset, to: next, starts: [] };
    // Written in the time that was valid just before the change.
    change.starts.push(formatUtc(after + offset).slice(0, -1));
    changes.set(key, change);
    offset = next;
  }

  const part = (kind: string, from: number, to: number, [start, ...more]: string[]): string[] => [
    `BEGIN:${kind}`,
    `DTSTART:${start}`,
    // One line each: some readers see only the first date of a list.
    ...more.map((date) => `RDATE:${date}`),
    `TZOFFSETFROM:${formatOffset(from)}`,
    `TZOFFSETTO:${formatOffset(to)}`,
    `END:${kind}`,
  ];
  return [
    'BEGIN:VTIMEZONE',
    `TZID:${zone}`,
    ...part('STANDARD', initial, initial, ['19000101T000000']),
    ...[...changes.values()].flatMap(({ from, to, starts }) =>
      part(to > from ? 'DAYLIGHT' : 'STANDARD', from, to, starts),
    ),
    'END:VTIMEZONE',
  ];
}
