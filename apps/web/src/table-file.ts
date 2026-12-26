import { named } from './people/titles';
import type { DayNumber } from '@rojan/calendar-core';
import { dayToIso, isoToDay, type PersonalData, type Recurrence } from '@rojan/event-engine';
import type { Localizer } from '@rojan/localization';
import { clampDay, engine } from './calendar';
import type { TextFile } from './platform/types';
import type { Settings } from './settings';

/** A spreadsheet would run a text that starts like a formula; it may come from an imported file. */
const harmless = (text: string): string => (/^[=+\-@\t\r]/.test(text) ? `'${text}` : text);

/** Months and years depend on the calendar of the series, which the gregorian dates do not show. */
export function repetition({ frequency, calendar, week }: Recurrence, l10n: Localizer): string {
  const name = l10n.text(`event.repeat.${frequency}`);
  const details =
    frequency === 'monthly' || frequency === 'yearly'
      ? l10n.text(`calendar.${calendar}`)
      : week?.days.map((day) => l10n.weekday(day)).join(l10n.locale === 'fa' ? '، ' : ', ');
  return details ? `${name} (${details})` : name;
}

/** The events as a table for a spreadsheet, one line per event or series. */
export function tableFile(
  { events, categories }: PersonalData,
  l10n: Localizer,
  primary: Settings['primary'],
  today: DayNumber,
): TextFile {
  const names = new Map(categories.map(({ id, name }) => [id, name]));
  // Gregorian dates are what a spreadsheet understands and sorts.
  const header = [
    l10n.text('event.title'),
    l10n.text('event.start'),
    l10n.text('event.startTime'),
    l10n.text('event.end'),
    l10n.text('event.endTime'),
    l10n.text('event.zone'),
    ...(primary === 'gregorian' ? [] : [l10n.text(`calendar.${primary}`)]),
    l10n.text('event.category'),
    l10n.text('event.location'),
    l10n.text('event.description'),
    l10n.text('event.repeat'),
    l10n.text('event.interval'),
    l10n.text('event.until'),
    l10n.text('event.count'),
  ];
  const key = ({ startDate, time }: PersonalData['events'][number]) =>
    `${startDate} ${time?.start ?? ''}`;
  const rows = [...events]
    .sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0))
    .map((event) => {
      const { recurrence: series, time } = event;
      const start = engine.fromDayNumber(clampDay(isoToDay(engine, event.startDate)), primary);
      const end = series?.end;
      return [
        named(l10n, event).title,
        event.startDate,
        time?.start,
        event.endDate,
        time?.end,
        time?.zone,
        ...(primary === 'gregorian' ? [] : [l10n.date(start)]),
        event.categoryId && names.get(event.categoryId),
        event.location,
        event.description,
        series && repetition(series, l10n),
        series && String(series.interval),
        end && 'until' in end ? end.until : '',
        end && 'count' in end ? String(end.count) : '',
      ];
    });
  // Where the comma separates decimals, spreadsheets expect semicolons.
  const separator = l10n.locale === 'de' ? ';' : ',';
  const cell = (text = ''): string => `"${harmless(text).replaceAll('"', '""')}"`;
  const lines = [header, ...rows].map((row) => row.map(cell).join(separator));
  return {
    name: `rojan-${dayToIso(engine, today)}.csv`,
    // The mark at the start tells Excel that this is UTF-8.
    text: `\uFEFF${lines.join('\r\n')}\r\n`,
    type: 'text/csv',
  };
}
