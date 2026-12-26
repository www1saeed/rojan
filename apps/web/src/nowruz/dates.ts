import type { DayNumber } from '@rojan/calendar-core';
import { engine } from '../calendar';
import type { AppState } from '../context';
import { localTime } from './model';

export type Writer = Pick<AppState, 'l10n' | 'l10nFor' | 'settings'>;

/** A day as the visitor counts, and also as Gregorian if that is something else. */
export function writeDate({ l10nFor, settings }: Writer, day: DayNumber): string {
  const write = (calendar: typeof settings.primary) =>
    l10nFor(calendar).date(engine.fromDayNumber(day, calendar));
  return settings.primary === 'gregorian'
    ? write('gregorian')
    : `${write(settings.primary)} (${write('gregorian')})`;
}

export const writeDay = (app: Writer, day: DayNumber): string =>
  [app.l10n.weekday(engine.weekday(day)), writeDate(app, day)].join(
    app.l10n.text('list.separator'),
  );

/** Day and time of a moment in a place. */
export function writeMoment(app: Writer, time: number, zone: string): string {
  const { l10n, l10nFor, settings } = app;
  const { day, clock } = localTime(time, zone);
  return [
    l10n.weekday(engine.weekday(day)),
    l10nFor(settings.primary).dayAndMonth(engine.fromDayNumber(day, settings.primary)),
    l10n.number(clock),
  ].join(l10n.text('list.separator'));
}
