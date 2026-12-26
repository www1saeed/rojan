import { X } from 'lucide-react';
import { lazy, useState, type ComponentType } from 'react';
import { useApp } from './context';

type Load<P> = () => Promise<{ default: ComponentType<P> }>;

/** A part with a file of its own, which is not needed for the calendar itself. */
export interface Later<P> {
  /** Loads it, so that it appears at once when it is shown. */
  readonly get: Load<P>;
  /** Needs a Suspense around it. */
  readonly Show: ComponentType<P>;
}

export function later<P extends object>(
  load: Load<P>,
  Missing: ComponentType<P> = NotLoaded,
): Later<P> {
  let Loaded: ComponentType<P> | undefined;
  const get: Load<P> = () =>
    load().then((found) => {
      Loaded = found.default;
      return found;
    });
  // The file can be missing, without a connection or after an update of the website.
  const Lazy = lazy(() => get().catch(() => ({ default: Missing }))) as ComponentType<P>;
  function Show(props: P) {
    // Decided once: with another component, the view would begin again and forget what was entered.
    const [Content] = useState<ComponentType<P>>(() => Loaded ?? Lazy);
    return <Content {...props} />;
  }
  return { get, Show };
}

export const laterDialog = <P extends { readonly onClose: () => void }>(load: Load<P>): Later<P> =>
  later(load, DialogNotLoaded);

function NotLoaded() {
  const { l10n } = useApp();
  return (
    <div className="empty">
      <p role="alert">{l10n.text('load.failed')}</p>
      <button type="button" onClick={() => window.location.reload()}>
        {l10n.text('load.again')}
      </button>
    </div>
  );
}

function DialogNotLoaded({ onClose }: { readonly onClose: () => void }) {
  const { l10n } = useApp();
  return (
    <dialog
      ref={(dialog) => {
        dialog?.showModal();
        return () => dialog?.close();
      }}
      aria-label={l10n.text('load.failed')}
      onCancel={onClose}
    >
      <NotLoaded />
      <button type="button" onClick={onClose}>
        <X size={18} aria-hidden="true" />
        {l10n.text('event.cancel')}
      </button>
    </dialog>
  );
}
