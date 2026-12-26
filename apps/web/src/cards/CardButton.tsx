import { Gift } from 'lucide-react';
import { useApp } from '../context';
import { openCards, type CardStart } from './handover';

/** Leads from a birthday or an occasion to the greeting cards. */
export function CardButton(props: {
  start: CardStart;
  title: string;
  onOpen?: () => Promise<void>;
}) {
  const { l10n } = useApp();
  const { start, title, onOpen } = props;
  return (
    <button
      type="button"
      className="card-button"
      aria-label={`${l10n.text('card.make')}: ${title}`}
      onClick={async () => {
        // The cards are another page, so whatever is still being stored would be lost.
        await onOpen?.();
        openCards(start, l10n.locale);
      }}
    >
      <Gift size={16} aria-hidden="true" />
      {l10n.text('card.short')}
    </button>
  );
}
