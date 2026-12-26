import { titleOf } from './people/titles';
import { CALENDAR_KINDS, type DayNumber } from '@rojan/calendar-core';
import type { EventOccurrence } from '@rojan/calendar-data';
import {
  dayToIso,
  occurrencesBetween,
  toInstant,
  type PersonalEvent,
  type PersonalOccurrence,
} from '@rojan/event-engine';
import { createLocalizer, direction } from '@rojan/localization';
import { prayerTimes } from '@rojan/prayer-times';
import { clampDay, engine, isRestDay } from './calendar';
import { digitsFor, viewerZone, type Settings } from './settings';

/** Without opening the app for longer, the widget asks to open it. */
export const WIDGET_DAYS = 400;
const MOST_EVENTS = 100;
const SEARCH_DAYS = [30, 120, WIDGET_DAYS];

/**
 * Everything the widget of Android shows, as finished texts, so that calendars and languages exist
 * only once. RojanWidget.java picks the day and the event.
 */
export interface WidgetContent {
  /** "system" or the name of a zone: decides which day it is. */
  readonly zone: string;
  readonly rtl: boolean;
  /** Shown when the days or events have run out, or the events belong to another zone. */
  readonly expired: string;
  readonly separator: string;
  readonly first: string;
  readonly days: readonly {
    readonly weekday: string;
    readonly date: string;
    readonly others: string;
    readonly occasions: string;
    readonly red: boolean;
    /** In chronological order. Missing unless the user wants them and has chosen a place. */
    readonly prayers?: readonly {
      readonly text: string;
      /** Milliseconds since 1970. */
      readonly at: number;
    }[];
  }[];
  /** The texts of the events are for this zone. */
  readonly eventZone: string;
  /** There are more events than the list has. */
  readonly moreEvents: boolean;
  /** Empty unless the user wants events on the home screen. */
  readonly events: readonly {
    /** First day; the widget adds the date only if that is not today. */
    readonly day: string;
    readonly date: string;
    readonly time: string;
    readonly title: string;
    /** End, in milliseconds since 1970. */
    readonly until: number;
  }[];
}

export function widgetContent(
  settings: Settings,
  occasions: (first: DayNumber, last: DayNumber) => readonly EventOccurrence[],
  events: readonly PersonalEvent[],
  today: DayNumber,
): WidgetContent {
  const { locale, primary, secondary } = settings;
  const l10n = createLocalizer(locale, settings.digits);
  const zone = viewerZone(settings);
  // One day back, in case the user travels west.
  const first = clampDay(today - 1);
  const last = clampDay(today + WIDGET_DAYS);
  const separator = l10n.text('list.separator');
  const isolate = (text: string) => `\u2068${text}\u2069`;

  const found = new Map<DayNumber, EventOccurrence[]>();
  for (const occurrence of occasions(first, last)) {
    found.set(occurrence.day, [...(found.get(occurrence.day) ?? []), occurrence]);
  }
  const date = (day: DayNumber, calendar: Settings['primary']) => {
    const value = engine.fromDayNumber(day, calendar);
    const text = createLocalizer(locale, digitsFor(settings, calendar)).date(value);
    return value.status && value.status !== 'official'
      ? `${text} (${l10n.text(`status.${value.status}`)})`
      : text;
  };
  const { prayerPlace: place, prayerMethod, nightRule } = settings;
  const prayers = (day: DayNumber, chosen: NonNullable<typeof place>) =>
    prayerTimes(engine.fromDayNumber(day, 'gregorian'), chosen, prayerMethod, nightRule).map(
      ({ name, at, time }) => ({
        // Stays on one line.
        text: `${l10n.text(`prayer.${name}`)} ${l10n.number(time)}`.replaceAll(' ', '\u00a0'),
        at,
      }),
    );
  const coming = comingEvents(settings.widgetEvent ? events : [], today, last, zone);
  const others = CALENDAR_KINDS.filter((kind) => kind !== primary && secondary.includes(kind));

  return {
    zone: settings.timeZone,
    rtl: direction(locale) === 'rtl',
    expired: l10n.text('widget.expired'),
    separator,
    first: dayToIso(engine, first),
    days: Array.from({ length: last - first + 1 }, (_, index) => {
      const day = first + index;
      const here = [...(found.get(day) ?? [])].sort(
        (a, b) => Number(b.event.isHoliday) - Number(a.event.isHoliday),
      );
      return {
        weekday: l10n.weekday(engine.weekday(day)),
        date: date(day, primary),
        others: others.map((calendar) => isolate(date(day, calendar))).join(' · '),
        occasions: here.map(({ event }) => event.title[locale]).join(separator),
        red: isRestDay(day, primary) || here.some(({ event }) => event.isHoliday),
        ...(settings.widgetPrayer && place ? { prayers: prayers(day, place) } : {}),
      };
    }),
    eventZone: zone,
    moreEvents: coming.more,
    events: coming.events.map((occurrence) => {
      const { firstDay, lastDay, time } = occurrence;
      return {
        day: dayToIso(engine, firstDay),
        date: l10n.dayAndMonth(engine.fromDayNumber(clampDay(firstDay), primary)),
        time: time ? l10n.number(time.start) : '',
        title: isolate(titleOf(l10n, occurrence)),
        until: time ? toInstant(lastDay, time.end, zone) : toInstant(lastDay + 1, '00:00', zone),
      };
    }),
  };
}

/** Looks only as far as needed; a daily event has hundreds of occurrences. */
function comingEvents(
  events: readonly PersonalEvent[],
  today: DayNumber,
  last: DayNumber,
  zone: string,
): { events: PersonalOccurrence[]; more: boolean } {
  for (const days of SEARCH_DAYS) {
    const end = Math.min(last, today + days);
    const found = occurrencesBetween(engine, events, today, end, zone);
    if (found.length > MOST_EVENTS) return { events: found.slice(0, MOST_EVENTS), more: true };
    if (end === last) return { events: found, more: false };
  }
  return { events: [], more: false };
}
