import type { PersonalEvent } from '@rojan/event-engine';
import { named } from '../people/titles';
import { useScience } from '../science/use-science';
import { linkTo } from './link';
import { ShareLink } from './ShareLink';
import { TEXTS } from './texts';

/** Makes a link that holds the event as it is stored. */
export function ShareEvent(props: { event: PersonalEvent; unsaved?: () => boolean }) {
  const { event, unsaved } = props;
  const { l10n, text } = useScience(TEXTS);
  return (
    <ShareLink
      title={named(l10n, event).title}
      hint={text('hint')}
      unsaved={unsaved}
      link={() => {
        const { url, without } = linkTo(event, l10n.locale);
        return { url, note: without.length > 0 ? text('without') : undefined };
      }}
    />
  );
}
