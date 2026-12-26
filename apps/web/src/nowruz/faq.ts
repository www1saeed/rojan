import { engine } from '../calendar';
import { CUSTOMS } from './customs-texts';
import { writeDate, writeDay, writeMoment, type Writer } from './dates';
import { IRAN, localTime, type Nowruz } from './model';
import { TEXTS } from './texts';

/** What many people ask, for the page and for search engines. */
export function questions(app: Writer, { year, time, day, sourceId }: Nowruz) {
  const { l10n } = app;
  const texts = CUSTOMS[l10n.locale];
  const iran = localTime(time, IRAN);
  const values: Record<string, string> = {
    year: l10n.number(year),
    weekday: l10n.weekday(engine.weekday(iran.day)),
    date: writeDate(app, iran.day),
    time: sourceId
      ? l10n.number(iran.clockWithSeconds)
      : TEXTS[l10n.locale].about.replace('{time}', l10n.number(iran.clock)),
    firstWeekday: l10n.weekday(engine.weekday(day)),
    first: writeDate(app, day),
    last: writeDay(app, day + 12),
    london: writeMoment(app, time, 'Europe/London'),
    newYork: writeMoment(app, time, 'America/New_York'),
    berlin: writeMoment(app, time, 'Europe/Berlin'),
  };
  const fill = (text: string) =>
    l10n.number(text).replace(/\{(\w+)\}/g, (match, name: string) => values[name] ?? match);
  return ([1, 2, 3, 4, 5] as const).map((i) => ({
    question: fill(texts[`q${i}`]),
    answer: fill(texts[`a${i}`]),
  }));
}
