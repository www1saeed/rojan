import { Share2 } from 'lucide-react';
import { useState } from 'react';
import { useScience } from '../science/use-science';
import { ShareDialog, type Shared } from './ShareDialog';
import { TEXTS } from './texts';
import './share.css';

/** The one way to share something: a button that opens the list of services. */
export function ShareButton(props: {
  title: string;
  /** Called when the list opens. */
  content: () => Shared;
  /** Whether the form around it holds changes that a link would not have. */
  unsaved?: (() => boolean) | undefined;
  label?: string;
  className?: string;
  /** Only the icon is seen; the label is its name. */
  iconOnly?: boolean;
}) {
  const { title, content, unsaved, className = 'share-open', iconOnly = false } = props;
  const { text } = useScience(TEXTS);
  const [shared, setShared] = useState<Shared>();
  const [refused, setRefused] = useState(false);
  const { label = text('share') } = props;
  return (
    <>
      <button
        type="button"
        className={className}
        {...(iconOnly ? { 'aria-label': label, 'data-tip': label } : {})}
        onClick={() => {
          const changed = unsaved?.() ?? false;
          setRefused(changed);
          if (!changed) setShared(content());
        }}
      >
        <Share2 size={18} aria-hidden="true" />
        {!iconOnly && <span>{label}</span>}
      </button>
      {unsaved && (
        <p role="status" className="hint">
          {refused && text('unsaved')}
        </p>
      )}
      {shared && <ShareDialog title={title} shared={shared} onClose={() => setShared(undefined)} />}
    </>
  );
}
