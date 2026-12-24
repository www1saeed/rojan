import type { DayNumber } from '@rojan/calendar-core';

const DAY = 86_400_000;
const UNIX_EPOCH_DAY = 2440588;
const MAX_LINE_BYTES = 75;

export const escapeText = (text: string): string =>
  text
    .replace(/\r\n?/g, '\n')
    // Other control characters are not allowed in the format.
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '')
    .replace(/[\\;,]/g, '\\$&')
    .replace(/\n/g, '\\n');

const utf8Length = (char: string): number => {
  const code = char.codePointAt(0)!;
  return code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
};

/** Breaks long lines as the format demands, never within a character. */
export function foldLine(line: string): string {
  let result = '';
  let bytes = 0;
  for (const char of line) {
    const size = utf8Length(char);
    if (bytes + size > MAX_LINE_BYTES) {
      result += '\r\n ';
      bytes = 1;
    }
    result += char;
    bytes += size;
  }
  return result;
}

/** YYYYMMDD */
export const formatDay = (day: DayNumber): string =>
  new Date((day - UNIX_EPOCH_DAY) * DAY).toISOString().slice(0, 10).replaceAll('-', '');

/** YYYYMMDDTHHMMSS, for a wall-clock time. */
export const formatLocal = (day: DayNumber, time: string): string =>
  `${formatDay(day)}T${time.replace(':', '')}00`;

/** YYYYMMDDTHHMMSSZ */
export const formatUtc = (instant: number): string =>
  `${new Date(instant).toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`;
