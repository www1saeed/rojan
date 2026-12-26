import { platform } from '@platform';
import { Copy, Download, Ellipsis, X } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useScience } from '../science/use-science';
import { ServiceIcon } from './ServiceIcon';
import { hrefOf, WEB_CHATS, type ShareService } from './services';
import { TEXTS } from './texts';
import { useServices } from './use-services';

export type Shared =
  | {
      readonly url: string;
      /** What is in the link, and who can read it. */
      readonly hint: string;
      /** What did not fit into the link. */
      readonly note?: string | undefined;
    }
  | { readonly name: string; readonly picture: () => Promise<Blob> };

type State = '' | 'copied' | 'failed' | 'pictureCopied' | 'pictureFailed';

/** Lists the services that the user has chosen, and the apps of the device. */
export function ShareDialog(props: { title: string; shared: Shared; onClose: () => void }) {
  const { title, shared, onClose } = props;
  const { text } = useScience(TEXTS);
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [state, setState] = useState<State>('');
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // Otherwise, the button to close has the focus while a picture is in the making.
    dialog?.focus();
    return () => dialog?.close();
  }, []);

  const { offered: services, appOf } = useServices();
  const attempt = (task: Promise<unknown>, done: State, failed: State) => {
    setState('');
    task.then(
      () => setState(done),
      () => setState(failed),
    );
  };
  // Not inside the form around the button, whose styles and events are not meant for it.
  return createPortal(
    <dialog
      ref={ref}
      className="share-dialog"
      tabIndex={-1}
      aria-labelledby={id}
      onClose={(e) => {
        if (!e.currentTarget.open) onClose();
      }}
    >
      <h2 id={id}>
        <bdi>{text('title', { title })}</bdi>
      </h2>
      {'url' in shared ? (
        <LinkWays {...{ title, shared, services, appOf, attempt }} />
      ) : (
        <PictureWays {...{ shared, services, appOf, attempt }} />
      )}
      <p role="status">{state && text(state)}</p>
      <p className="hint">{text('service')}</p>
      <button type="button" className="share-close" onClick={onClose}>
        <X size={18} aria-hidden="true" />
        {text('close')}
      </button>
    </dialog>,
    document.body,
  );
}

interface Ways<Kind> {
  shared: Kind;
  services: readonly ShareService[];
  appOf: (service: ShareService) => string | undefined;
  attempt: (task: Promise<unknown>, done: State, failed: State) => void;
}

function LinkWays(props: Ways<Extract<Shared, { url: string }>> & { title: string }) {
  const { title, shared, services, appOf, attempt } = props;
  const { text } = useScience(TEXTS);
  const { url, hint, note } = shared;
  const { shareLink, copyText, apps } = platform;
  return (
    <>
      <ul className="share-services">
        {services.map((service) => {
          const app = appOf(service);
          const face = (
            <>
              <ServiceIcon service={service} />
              {text(service)}
            </>
          );
          return (
            <li key={service}>
              {apps && app ? (
                <button
                  type="button"
                  onClick={() => attempt(apps.sendLink({ title, url }, app), '', 'failed')}
                >
                  {face}
                </button>
              ) : (
                <a
                  href={hrefOf(service, title, url)}
                  // These two open no page.
                  {...(service === 'mail' || service === 'sms'
                    ? {}
                    : { target: '_blank', rel: 'noopener noreferrer' })}
                >
                  {face}
                </a>
              )}
            </li>
          );
        })}
        {shareLink && (
          <li>
            <button type="button" onClick={() => attempt(shareLink({ title, url }), '', 'failed')}>
              <MoreIcon />
              {text('more')}
            </button>
          </li>
        )}
      </ul>
      <div className="share-link">
        <input
          readOnly
          dir="ltr"
          aria-label={text('link')}
          value={url}
          onFocus={(e) => e.target.select()}
        />
        <button type="button" onClick={() => attempt(copyText(url), 'copied', 'failed')}>
          <Copy size={18} aria-hidden="true" />
          {text('copy')}
        </button>
      </div>
      {note && <p>{note}</p>}
      <p className="hint">
        {hint} {text('copyOnly')}
      </p>
      {services.length > 0 && <p className="hint">{text('choose')}</p>}
    </>
  );
}

/** The rules of the page allow no "blob:" pictures. */
const dataAddress = (data: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error!);
    reader.readAsDataURL(data);
  });

function PictureWays(props: Ways<Exclude<Shared, { url: string }>>) {
  const { shared, services, appOf, attempt } = props;
  const { text } = useScience(TEXTS);
  const { apps } = platform;
  const { shareImage, copyImage, save } = platform.files;
  const [made, setMade] = useState<{ data: Blob; address: string } | 'failed'>();
  const [blocked, setBlocked] = useState<ShareService>();
  // Made once, before a click: browsers share and copy only shortly after one.
  const [{ name, picture }] = useState(shared);
  useEffect(() => {
    let wanted = true;
    void (async () => {
      const data = await picture();
      const address = await dataAddress(data);
      if (wanted) setMade({ data, address });
    })().catch(() => wanted && setMade('failed'));
    return () => {
      wanted = false;
    };
  }, [picture]);
  if (made === 'failed') {
    return (
      <p role="alert" className="error">
        {text('pictureFailed')}
      </p>
    );
  }
  const file = made && ({ name, type: 'image/png', data: made.data } as const);
  // The browser of a phone cannot open the app at a chat; its own list can.
  const pasted = copyImage && platform.install?.device() === 'computer' ? copyImage : undefined;
  const sent = services.filter((service) => (pasted ? WEB_CHATS[service] : appOf(service)));
  const send = async (service: ShareService) => {
    setBlocked(undefined);
    if (apps) return apps.sendImage(file!, appOf(service)!);
    // In this order, because the clipboard is only for the page in front.
    await pasted!(Promise.resolve(file!.data));
    const page = window.open(WEB_CHATS[service], '_blank');
    if (page) page.opener = null;
    else setBlocked(service);
  };
  return (
    <>
      {made ? (
        <img className="share-picture" src={made.address} alt={text('picture')} />
      ) : (
        <div className="share-picture" />
      )}
      {(sent.length > 0 || shareImage) && (
        <ul className="share-services">
          {sent.map((service) => (
            <li key={service}>
              <button
                type="button"
                disabled={!file}
                onClick={() => attempt(send(service), apps ? '' : 'pictureCopied', 'pictureFailed')}
              >
                <ServiceIcon service={service} />
                {text(service)}
              </button>
            </li>
          ))}
          {shareImage && (
            <li>
              <button
                type="button"
                disabled={!file}
                onClick={() => attempt(shareImage(file!), '', 'pictureFailed')}
              >
                <MoreIcon />
                {text('more')}
              </button>
            </li>
          )}
        </ul>
      )}
      <div className="share-files">
        {copyImage && (
          <button
            type="button"
            disabled={!file}
            onClick={() =>
              attempt(copyImage(Promise.resolve(file!.data)), 'pictureCopied', 'pictureFailed')
            }
          >
            <Copy size={18} aria-hidden="true" />
            {text('copyPicture')}
          </button>
        )}
        <button
          type="button"
          disabled={!file}
          onClick={() => attempt(save(file!), '', 'pictureFailed')}
        >
          <Download size={18} aria-hidden="true" />
          {text('savePicture')}
        </button>
      </div>
      {blocked && (
        <a href={WEB_CHATS[blocked]} target="_blank" rel="noopener noreferrer">
          {text('openService', { name: text(blocked) })}
        </a>
      )}
      {sent.length > 0 && (
        <p className="hint">
          {pasted && text('pasteHint')} {text('choose')}
        </p>
      )}
    </>
  );
}

const MoreIcon = () => (
  <span className="service-icon" data-service="more" aria-hidden="true">
    <Ellipsis />
  </span>
);
