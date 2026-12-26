import type { PersonalEvent, PersonalOccurrence } from '@rojan/event-engine';
import type { Localizer } from '@rojan/localization';

/** An event as others should read it: "Birthday of Sara", and not only the name. */
export const named = (l10n: Localizer, event: PersonalEvent): PersonalEvent =>
  event.person
    ? { ...event, title: l10n.text(`person.${event.person.kind}`, { name: event.title }) }
    : event;

/** The title of one occurrence, with the age if it is known. */
export function titleOf(l10n: Localizer, { event, step }: PersonalOccurrence): string {
  const { title } = named(l10n, event);
  // Step 0 is the day of the birth itself.
  return event.person?.yearKnown && step > 0
    ? l10n.text('person.age', { title, age: step })
    : title;
}
