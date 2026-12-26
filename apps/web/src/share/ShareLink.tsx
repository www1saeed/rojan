import { platform } from '@platform';
import { Copy, Link, Mail, Send, Share2 } from 'lucide-react';
import { useId, useState } from 'react';
import { useScience } from '../science/use-science';
import { targetsFor } from './targets';
import { TEXTS } from './texts';
import './share.css';

/** A button that makes a link, and the ways to send it. */
export function ShareLink(props: {
  title: string;
  /** What is in the link, and who can read it. */
  hint: string;
  /** Called when the link is shown. The note says what did not fit into it. */
  link: () => { readonly url: string; readonly note?: string | undefined };
  /** Whether the form around it holds changes that the link would not have. */
  unsaved?: (() => boolean) | undefined;
}) {
  const { title, hint, link, unsaved = () => false } = props;
  const { text } = useScience(TEXTS);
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
  const { url, note } = link();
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
      <p className="hint">{hint}</p>
      <p className="hint">{text('copyOnly')}</p>
      {note && <p>{note}</p>}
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
      {/* The app for Android has the list of the system, which knows them all. */}
      {platform.install && (
        <div className="share-targets" role="group" aria-label={text('directly')}>
          {targetsFor(title, url).map(({ id, href }) => (
            <a
              key={id}
              className="button-like"
              href={href}
              // An address for mail opens no page.
              {...(id === 'mail' ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
              onClick={(e) => {
                if (!unsaved()) return setState('');
                e.preventDefault();
                setState('unsaved');
              }}
            >
              {id === 'mail' ? (
                <Mail size={18} aria-hidden="true" />
              ) : (
                <Send size={18} aria-hidden="true" />
              )}
              {id === 'mail' ? text('mail') : id}
            </a>
          ))}
          <p className="hint">{text('service')}</p>
        </div>
      )}
      <p role="status" className="hint">
        {state && text(state)}
      </p>
    </section>
  );
}
