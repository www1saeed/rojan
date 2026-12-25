import type { CalendarKind } from '@rojan/calendar-core';
import { datesOf, dayAt, engine, eventCalendar } from './days';
import { localizers } from './localizers';
import { zoneOf, type Settings } from './settings';

const COLORS: Record<CalendarKind, string> = {
  'solar-hijri': '#8a5300',
  gregorian: '#23508f',
  'lunar-hijri': '#6b45a8',
};

export interface Badge {
  /** Empty for none. */
  readonly text: string;
  readonly color: string;
  /** Shown when the mouse is on the icon. */
  readonly title: string;
}

export function badgeAt(now: Date, settings: Settings): Badge {
  const { l10n, l10nFor } = localizers(settings);
  const { badge, primary } = settings;
  const day = dayAt(now, zoneOf(settings));
  const shown = badge === 'off' ? undefined : engine.fromDayNumber(day, badge);
  const holidays = eventCalendar.on(day).filter(({ event }) => event.isHoliday);
  return {
    text: shown ? l10nFor(shown.calendar).number(shown.day) : '',
    color: COLORS[shown?.calendar ?? primary],
    title: [
      l10n.weekday(engine.weekday(day)),
      ...datesOf(day, primary).map((date) => l10nFor(date.calendar).date(date)),
      ...holidays.map(({ event }) => event.title[settings.locale]),
    ].join('\n'),
  };
}

const MINUTE = 60_000;

/** When the next day begins in a time zone, also on days that are longer or shorter. */
export function nextDayStart(now: Date, timeZone?: string): number {
  const today = dayAt(now, timeZone);
  let before = Math.floor(now.getTime() / MINUTE);
  let after = before + 26 * 60;
  while (after - before > 1) {
    const middle = Math.floor((before + after) / 2);
    if (dayAt(new Date(middle * MINUTE), timeZone) === today) before = middle;
    else after = middle;
  }
  return after * MINUTE;
}
