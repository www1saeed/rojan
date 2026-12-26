import type { EventOccurrence } from '@rojan/calendar-data';
import { escapeText, foldLine, formatDay, formatUtc } from '@rojan/ical';
import { createLocalizer, type Locale } from '@rojan/localization';
import brand from '../../../../config/brand.json';
import { engine } from '../calendar';
import { CALENDAR_YEARS } from '../pages/addresses';
import { solarYear } from '../year/model';
import { TEXTS } from './texts';

/** Below the start of the website. This address is in the calendars of others: it must never change. */
export const holidayPath = (locale: Locale): string => `ics/iran-holidays-${locale}.ics`;

/** What other calendars subscribe to. The Android app names the website as well. */
export const holidayAddress = (locale: Locale): string => `${brand.url}/${holidayPath(locale)}`;

/**
 * The same holiday keeps its ID when the moon moves it by a day. The year is that of its own
 * calendar, because a holiday of the moon can come twice in one solar year.
 */
function idOf({ event, day }: EventOccurrence): string {
  const calendar = 'easter' in event.rule ? 'gregorian' : event.rule.calendar;
  const { year } = engine.fromDayNumber(day, calendar);
  return `${event.id}-${year}@${new URL(brand.url).host}`;
}

/** The public holidays of all years with official data, for other calendars. */
export function holidayFile(locale: Locale, now: number): string {
  const l10n = createLocalizer(locale, locale === 'fa' ? 'persian' : 'latin');
  const texts = TEXTS[locale];
  const lines = CALENDAR_YEARS.flatMap((year) => solarYear(year).holidays).flatMap((holiday) => {
    const { event, day, dateStatus } = holiday;
    const open = dateStatus !== undefined && dateStatus !== 'official';
    const date = l10n.date(engine.fromDayNumber(day, 'solar-hijri'));
    return [
      'BEGIN:VEVENT',
      `UID:${idOf(holiday)}`,
      `DTSTAMP:${formatUtc(now)}`,
      `DTSTART;VALUE=DATE:${formatDay(day)}`,
      `DTEND;VALUE=DATE:${formatDay(day + 1)}`,
      `SUMMARY:${escapeText(event.title[locale])}`,
      `DESCRIPTION:${escapeText([date, texts.note, ...(open ? [texts.unsure] : [])].join('\n'))}`,
      // A holiday does not make anyone busy.
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    ];
  });
  const name = escapeText(texts.name);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${brand.name}//${brand.name}//EN`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `NAME:${name}`,
    `X-WR-CALNAME:${name}`,
    // How often to look for changes: the newer property, and the one that Outlook knows.
    'REFRESH-INTERVAL;VALUE=DURATION:P1D',
    'X-PUBLISHED-TTL:P1D',
    ...lines,
    'END:VCALENDAR',
  ]
    .map((line) => `${foldLine(line)}\r\n`)
    .join('');
}
