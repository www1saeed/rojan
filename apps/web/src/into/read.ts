import { parseQuick, type QuickEntry, type QuickOptions } from '../quick/parse';
import type { SharedText } from './shared';

/** As many characters as the notes of an event can have. */
export const MOST_TEXT = 20_000;
const LONGEST_LINE = 300;
const LONGEST_TITLE = 100;
const MOST_LINES = 60;

const shortened = (text: string): string => {
  if (text.length <= LONGEST_TITLE) return text;
  const cut = text.slice(0, LONGEST_TITLE);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), LONGEST_TITLE / 2)).trimEnd()}…`;
};

/**
 * Looks for a day and a time in a message. Only a suggestion: the user sees it in the form before
 * anything is stored. The notes keep the text, unless the title already says it all.
 */
export function readShared(
  { text, title: subject = '' }: SharedText,
  options: QuickOptions,
): { readonly entry: QuickEntry; readonly notes: string } {
  const whole = text.trim().slice(0, MOST_TEXT);
  // The digits of an address are no date.
  const withoutLinks = whole.replace(/https?:\/\/\S+/gi, ' ');
  const lines = [subject, ...withoutLinks.split(/\r?\n/)]
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .slice(0, MOST_LINES);
  const entries = lines.map((line) => parseQuick(line.slice(0, LONGEST_LINE), options));
  const dated = entries.filter(({ day }) => day !== undefined);
  // "At 6 pm" in a line of its own does not mean today if another line names a day.
  const named = dated.filter(({ assumed }) => !assumed);
  const best = named.find(({ time }) => time) ?? named[0] ?? dated[0];
  const time = best?.time ?? (best && entries.find((entry) => entry.time)?.time);
  // The first line is the heading, and what is left of it is better if it also names the day.
  const heading = best && entries[0] === best ? best.title : lines[0];
  const title = shortened(heading || lines[0] || '');
  const complete = lines.length <= 1 && withoutLinks === whole && !title.endsWith('…');
  return {
    entry: {
      ...(best ?? { calendar: options.calendar }),
      title,
      ...(time ? { time } : {}),
    },
    notes: complete ? '' : whole,
  };
}
