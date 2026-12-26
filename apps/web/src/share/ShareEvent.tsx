import type { PersonalEvent } from '@rojan/event-engine';
import { named } from '../people/titles';
import { useScience } from '../science/use-science';
import { linkTo } from './link';
import { ShareButton } from './ShareButton';
import { TEXTS } from './texts';

/** Makes a link that holds the event as it is stored. */
export function ShareEvent(props: {
  event: PersonalEvent;
  unsaved?: () => boolean;
  label?: string;
  className?: string;
  iconOnly?: boolean;
}) {
  const { event, unsaved, ...button } = props;
  const { l10n, text } = useScience(TEXTS);
  return (
    <ShareButton
      title={named(l10n, event).title}
      unsaved={unsaved}
      {...button}
      content={() => {
        const { url, without } = linkTo(event, l10n.locale);
        return { url, hint: text('hint'), note: without.length > 0 ? text('without') : undefined };
      }}
    />
  );
}
