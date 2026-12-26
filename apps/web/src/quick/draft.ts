import type { DayNumber } from '@rojan/calendar-core';
import type { Localizer } from '@rojan/localization';
import { engine } from '../calendar';
import { dateFields, newDraft, type EventDraft } from '../event-draft';
import { viewerZone, type Settings } from '../settings';
import type { QuickEntry } from './parse';

/** Fills the form for an event with what was understood. */
export function draftFrom(
  entry: QuickEntry,
  fallback: DayNumber,
  settings: Settings,
  number: Localizer['number'],
): EventDraft {
  const { title, calendar, time, frequency = 'never', monthDay = 'date', weekdays = [] } = entry;
  const { day = fallback, lastDay = day } = entry;
  const base = newDraft(day, {
    calendar,
    zone: viewerZone(settings),
    number,
    weekStart: settings.weekStart,
  });
  const last = time?.overnight && lastDay === day ? day + 1 : lastDay;
  return {
    ...base,
    title,
    frequency,
    monthDay,
    otherWeekdays: weekdays.filter((weekday) => weekday !== engine.weekday(day)),
    end: dateFields(last, calendar, number),
    ...(time ? { allDay: false, startTime: time.start, endTime: time.end } : {}),
  };
}

/** Day, time and repetition in words. */
export function whenOf(
  { day, lastDay, time, frequency, weekdays, calendar }: QuickEntry,
  l10n: Localizer,
): string {
  if (day === undefined) return '';
  const date = (of: number) => l10n.date(engine.fromDayNumber(of, calendar));
  return [
    l10n.weekday(engine.weekday(day)),
    lastDay === undefined ? date(day) : `${date(day)} – ${date(lastDay)}`,
    time && l10n.number(`${time.start}–${time.end}`),
    frequency && l10n.text(`event.repeat.${frequency}`),
    weekdays?.map((weekday) => l10n.weekday(weekday)).join(l10n.text('list.separator')),
  ]
    .filter(Boolean)
    .join(l10n.text('list.separator'));
}
