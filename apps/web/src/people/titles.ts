import type { PersonalEvent, PersonalOccurrence } from '@rojan/event-engine';
import { createLocalizer, LOCALES, type Localizer } from '@rojan/localization';
import { isTaskEvent } from '../tasks/model';

/** An event as others should read it: "Birthday of Sara", and not only the name. */
export const named = (l10n: Localizer, event: PersonalEvent): PersonalEvent =>
  event.person
    ? { ...event, title: l10n.text(`person.${event.person.kind}`, { name: event.title }) }
    : event;

const ALL_LANGUAGES = LOCALES.map((locale) => createLocalizer(locale, 'latin'));

/** Every title under which others may know the event, whatever language the app had then. */
export const titlesOf = (event: PersonalEvent): readonly string[] =>
  event.person
    ? [event.title, ...ALL_LANGUAGES.map((l10n) => named(l10n, event).title)]
    : [event.title];

/** The title of one occurrence, with the age if it is known. */
export function titleOf(l10n: Localizer, { event, step }: PersonalOccurrence): string {
  const { title } = named(l10n, event);
  if (isTaskEvent(event)) return `☐ ${title}`;
  // Step 0 is the day of the birth itself.
  return event.person?.yearKnown && step > 0
    ? l10n.text('person.age', { title, age: step })
    : title;
}
