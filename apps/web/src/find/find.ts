import type { DayNumber } from '@rojan/calendar-core';
import { bundledData, type EventOccurrence } from '@rojan/calendar-data';
import type { Task, TaskList } from '@rojan/event-engine';
import { createLocalizer, LOCALES, type Locale } from '@rojan/localization';
import { engine, eventCalendar } from '../calendar';
import { PAGES, type Target } from '../pages/addresses';
import { metaOf } from '../pages/meta';
import { parseQuick } from '../quick/parse';
import { occasionFilter, textFilter } from '../search';
import type { Settings } from '../settings';

/** The day that a text names and nothing else, such as "13 Farvardin", "1406/1/13" or "Friday". */
export function findDay(
  query: string,
  { primary, weekStart }: Pick<Settings, 'primary' | 'weekStart'>,
  today: DayNumber,
): DayNumber | undefined {
  const { title, day, time, frequency } = parseQuick(query, {
    today,
    minute: 0,
    calendar: primary,
    weekStart,
  });
  return title === '' && !time && !frequency ? day : undefined;
}

/** Every occasion comes back within two years, except those of a year without official data. */
const AHEAD = 800;

/** The next time of each occasion, soonest first, also of those hidden in the settings. */
export function findOccasions(
  query: string,
  today: DayNumber,
  locale: Locale,
): readonly EventOccurrence[] {
  const own = textFilter(query);
  const any = occasionFilter(query);
  const inOwn = bundledData.events.some(({ title }) => own(title[locale]));
  // Other languages only help where the own one has nothing: "Mond" is not Easter Monday.
  const matches: typeof any = inOwn ? ({ title }) => own(title[locale]) : any;
  const found = new Map<string, EventOccurrence>();
  const last = Math.min(today + AHEAD, engine.range.last);
  for (const occurrence of eventCalendar.between(today, last)) {
    const { id } = occurrence.event;
    if (!found.has(id) && matches(occurrence.event)) found.set(id, occurrence);
  }
  return [...found.values()];
}

/** What is open comes first. */
export function findTasks(
  query: string,
  tasks: readonly Task[] = [],
  lists: readonly TaskList[] = [],
): readonly Task[] {
  const matches = textFilter(query);
  const names = new Map(lists.map(({ id, name }) => [id, name]));
  return tasks
    .filter(({ title, notes = '', steps = [], listId = '' }) =>
      matches([title, notes, names.get(listId), ...steps.map(({ text }) => text)].join('\n')),
    )
    .sort((a, b) => Number(Boolean(a.doneAt)) - Number(Boolean(b.doneAt)));
}

/** Views of the user's own calendar, which are not in the list of pages. */
const OWN_VIEWS = [
  'tasks',
  'birthdays',
  'cards',
  'settings',
  'year',
  'month',
  'week',
  'day',
  'agenda',
  'print',
] as const;
const WITHOUT_ABOUT: readonly Target[] = OWN_VIEWS;

export interface FoundPage {
  readonly target: Target;
  readonly title: string;
  readonly about: string;
}

function pageIn(target: Target, locale: Locale): FoundPage {
  if (WITHOUT_ABOUT.includes(target)) {
    const view = target as (typeof OWN_VIEWS)[number];
    return { target, title: createLocalizer(locale, 'latin').text(`view.${view}`), about: '' };
  }
  const { title, description } = metaOf(target, locale);
  return { target, title: title.split(' | ')[0]!, about: description };
}

/** Pages with the words in their title, in any language, and then those that only mention them. */
export function findPages(query: string, locale: Locale, installable: boolean): FoundPage[] {
  const matches = textFilter(query);
  const targets = [...OWN_VIEWS, ...PAGES].filter((page) => page !== 'install' || installable);
  const ranked = targets.map((target) => {
    const all = LOCALES.map((other) => pageIn(target, other));
    const rank = all.some(({ title }) => matches(title))
      ? 0
      : all.some(({ title, about }) => matches(`${title}\n${about}`))
        ? 1
        : 2;
    return { target, rank };
  });
  return ranked
    .filter(({ rank }) => rank < 2)
    .sort((a, b) => a.rank - b.rank)
    .map(({ target }) => pageIn(target, locale));
}
