import { platform } from '@platform';
import type { PersonalEvent } from '@rojan/event-engine';
import { Copy, Link, Share2 } from 'lucide-react';
import { useId, useState } from 'react';
import { named } from '../people/titles';
import { useScience } from '../science/use-science';
import { linkTo } from './link';
import { TEXTS } from './texts';
import './share.css';

/** Makes a link that holds the event as it is stored. */
export function ShareEvent(props: {
  event: PersonalEvent;
  /** Whether the form around it holds changes that the link would not have. */
  unsaved?: () => boolean;
}) {
  const { event, unsaved = () => false } = props;
  const { l10n, text } = useScience(TEXTS);
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<'' | 'copied' | 'failed' | 'unsaved'>('');
  const field = useId();
  if (!open) {
    return (
      <>
        <button
          type="button"
          className="share-open"
          onClick={() => (unsaved() ? setState('unsaved') : setOpen(true))}
        >
          <Link size={18} aria-hidden="true" />
          {text('button')}
        </button>
        <p role="status" className="hint">
          {state && text(state)}
        </p>
      </>
    );
  }
  const { url, without } = linkTo(event, l10n.locale);
  const { title } = named(l10n, event);
  const { shareLink, copyText } = platform;
  const attempt = (task: () => Promise<void>, done: '' | 'copied') => {
    if (unsaved()) return setState('unsaved');
    setState('');
    task().then(
      () => setState(done),
      () => setState('failed'),
    );
  };
  return (
    <section className="share-event" aria-label={text('button')}>
      <h3>
        <bdi>{text('title', { title })}</bdi>
      </h3>
      <p className="hint">{text('hint')}</p>
      <p className="hint">{text('copyOnly')}</p>
      {without.length > 0 && <p>{text('without')}</p>}
      <label htmlFor={field} className="visually-hidden">
        {text('link')}
      </label>
      <input id={field} readOnly dir="ltr" value={url} onFocus={(e) => e.target.select()} />
      <div className="card-actions">
        {shareLink && (
          <button
            type="button"
            className="primary"
            onClick={() => attempt(() => shareLink({ title, url }), '')}
          >
            <Share2 size={18} aria-hidden="true" />
            {text('share')}
          </button>
        )}
        <button
          type="button"
          className={shareLink ? undefined : 'primary'}
          onClick={() => attempt(() => copyText(url), 'copied')}
        >
          <Copy size={18} aria-hidden="true" />
          {text('copy')}
        </button>
      </div>
      <p role="status" className="hint">
        {state && text(state)}
      </p>
    </section>
  );
}
