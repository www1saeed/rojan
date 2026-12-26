import type { Weekday } from '@rojan/calendar-core';
import type { Frequency } from '@rojan/event-engine';

/**
 * What people write for a time, in all three languages at once: whoever uses Rojan in German may still
 * write in Persian. Words are written without spaces, because they are compared that way.
 */
const words = <T>(entries: readonly (readonly [string, T])[]): ReadonlyMap<string, T> =>
  new Map(entries.flatMap(([names, value]) => names.split('|').map((name) => [name, value])));

export const RELATIVE_DAYS = words([
  ['today|heute|امروز', 0],
  ['tomorrow|morgen|فردا', 1],
  ['dayaftertomorrow|ubermorgen|پسفردا', 2],
]);

export const PARTS = { morning: 'morning', noon: 'noon', evening: 'evening' } as const;
export type Part = keyof typeof PARTS;
export const DAY_PARTS = words<Part>([
  ['am|inthemorning|morgens|fruh|vormittags|صبح', 'morning'],
  ['noon|mittags|ظهر', 'noon'],
  [
    'pm|intheafternoon|intheevening|atnight|nachmittags|nachmittag|abends|abend|بعدازظهر|عصر|شب|غروب',
    'evening',
  ],
]);
/** These name the day as well. */
export const TONIGHT = words([['tonight|heuteabend|امشب|امروزعصر', true]]);

export const WEEKDAYS = words<Weekday>([
  ['sunday|sonntag|یکشنبه', 0],
  ['monday|montag|دوشنبه', 1],
  ['tuesday|dienstag|سهشنبه', 2],
  ['wednesday|mittwoch|چهارشنبه', 3],
  ['thursday|donnerstag|پنجشنبه', 4],
  ['friday|freitag|جمعه', 5],
  ['saturday|samstag|sonnabend|شنبه', 6],
]);

export const NEXT_WEEK = words([
  ['nextweek|nachstewoche|nachsterwoche|هفتهبعد|هفتهدیگر|هفتهدیگه|هفتهاینده', true],
]);
export const NEXT = words([['next|coming|nachsten|nachster|nachste|kommenden', true]]);
/** In Persian, "next" follows the weekday. */
export const NEXT_AFTER = words([['بعد|بعدی|اینده', true]]);

export const EVERY = words([['every|jeden|jede|jedes|هر', true]]);
export const WORKDAYS = words<readonly Weekday[]>([['everyweekday|eachweekday', [1, 2, 3, 4, 5]]]);
export const PERIODS = words<Frequency>([
  ['day|tag|روز', 'daily'],
  ['week|woche|هفته', 'weekly'],
  ['month|monat|ماه', 'monthly'],
  ['year|jahr|سال', 'yearly'],
]);
/** The first Monday; -1 is the last one. */
export const ORDINALS = words<1 | 2 | 3 | 4 | -1>([
  ['first|1st|ersten|erster|1.|اولین', 1],
  ['second|2nd|zweiten|zweiter|2.|دومین', 2],
  ['third|3rd|dritten|dritter|3.|سومین', 3],
  ['fourth|4th|vierten|vierter|4.|چهارمین', 4],
  ['last|letzten|letzter|اخرین', -1],
]);
export const EVERY_MONTH = words([
  [
    'ofeverymonth|ofeachmonth|everymonth|eachmonth|imjedenmonat|jedenmonat|jedesmonats|injedemmonat|هرماه|درهرماه',
    true,
  ],
]);
export const OF_MONTH = words([['ofthemonth|inthemonth|immonat|desmonats|ماه', true]]);
export const ADVERBS = words<Frequency>([
  ['daily|taglich|روزانه', 'daily'],
  ['weekly|wochentlich|هفتگی', 'weekly'],
  ['monthly|monatlich|ماهانه', 'monthly'],
  ['yearly|annually|jahrlich|سالانه', 'yearly'],
]);

export type Span = 'minutes' | 'hours' | 'days' | 'weeks' | 'months' | 'years';
export const SPANS = words<Span>([
  ['minute|minutes|minuten|دقیقه', 'minutes'],
  ['hour|hours|stunde|stunden|ساعت', 'hours'],
  ['day|days|tag|tage|tagen|روز', 'days'],
  ['week|weeks|woche|wochen|هفته', 'weeks'],
  ['month|months|monat|monate|monaten|ماه', 'months'],
  ['year|years|jahr|jahre|jahren|سال', 'years'],
]);
export const IN = words([['in', true]]);
export const LATER = words([['دیگر|دیگه|بعد', true]]);
export const FOR = words([['for|fur|برای|بهمدت', true]]);

/** Words that only lead to a time, and mean nothing without it. */
export const AT = words([['at|um|ab|gegen|ساعت', true]]);
export const FROM = words([['from|von|vom|از|ازساعت', true]]);
export const UNTIL = words([['to|until|till|bis|تا|-|–', true]]);
export const ON = words([['on|onthe|am|den|der|dem|the|در|روز|درروز', true]]);
export const CLOCK = words([["uhr|oclock|o'clock|o’clock", true]]);
export const HALF = words([
  ['ونیم', 30],
  ['وربع', 15],
]);

/** "Halb 9" is half past eight. */
export const HALF_TO = words([['halb', true]]);
export const AND = words([['and|und|و|&', true]]);
export const DASH = words([['–|-', true]]);

export const NUMBERS = words([
  ['one|eins|یک', 1],
  ['two|zwei|دو', 2],
  ['three|drei|سه', 3],
  ['four|vier|چهار', 4],
  ['five|funf|پنج', 5],
  ['six|sechs|شش', 6],
  ['seven|sieben|هفت', 7],
  ['eight|acht|هشت', 8],
  ['nine|neun|نه', 9],
  ['ten|zehn|ده', 10],
  ['eleven|elf|یازده', 11],
  ['twelve|zwolf|دوازده', 12],
]);
export const OF = words([['of|ماه', true]]);
