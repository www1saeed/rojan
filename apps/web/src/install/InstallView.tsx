import { platform } from '@platform';
import {
  BookmarkPlus,
  Copy,
  Download,
  Ellipsis,
  Laptop,
  MonitorDown,
  Settings2,
  Share,
  Smartphone,
  SquarePlus,
  TabletSmartphone,
} from 'lucide-react';
import { useSyncExternalStore, type ReactNode } from 'react';
import brand from '../../../../config/brand.json';
import release from '../../../../config/android-release.json';
import { PanelTitle } from '../PanelTitle';
import { to } from '../pages/addresses';
import { siteName } from '../pages/meta';
import { useScience } from '../science/use-science';
import '../science/sky.css';
import { DEVICES, type Device } from './device';
import './install.css';
import { TEXTS, type Texts } from './texts';

type Key = keyof Texts;
const never = () => () => undefined;

/** The pages of the website are written without a browser, so for no device in particular. */
const IN_BROWSER = typeof document !== 'undefined';

/** How Rojan gets onto each device. The one in the hands of the reader comes first. */
export default function InstallView() {
  const { text } = useScience(TEXTS);
  const { install } = platform;
  const canAsk = useSyncExternalStore(
    install?.subscribe ?? never,
    () => install?.canAsk() ?? false,
    () => false,
  );
  const own = IN_BROWSER ? install?.device() : undefined;
  const order = [...DEVICES].sort((a, b) => Number(b === own) - Number(a === own));
  return (
    <article className="install">
      <section className="sky install-hero">
        <h1>{text('title')}</h1>
        <p>{text('lead')}</p>
        {IN_BROWSER && install?.installed() && <p className="installed">{text('installed')}</p>}
        {canAsk && (
          <button type="button" className="primary" onClick={() => void install?.ask()}>
            <MonitorDown size={18} aria-hidden="true" />
            {text('now')}
          </button>
        )}
      </section>
      {order.map((device) => (
        <Guide key={device} device={device} />
      ))}
    </article>
  );
}

function Guide({ device }: { device: Device }) {
  if (device === 'ios') return <Ios />;
  return device === 'android' ? <Android /> : <Computer />;
}

/** Text in which the names of buttons stand out. They can be in another language. */
function Marked({ children }: { children: string }) {
  return children.split('**').map((part, index) =>
    index % 2 ? (
      <strong key={index}>
        <bdi>{part}</bdi>
      </strong>
    ) : (
      part
    ),
  );
}

function Ios() {
  const { l10n, text } = useScience(TEXTS);
  const steps: readonly { key: Key; more: Key; drawing: ReactNode }[] = [
    { key: 'ios.1', more: 'ios.1.more', drawing: <AddressDrawing /> },
    { key: 'ios.2', more: 'ios.2.more', drawing: <ShareDrawing /> },
    { key: 'ios.3', more: 'ios.3.more', drawing: <ListDrawing /> },
    { key: 'ios.4', more: 'ios.4.more', drawing: <AddDrawing /> },
  ];
  return (
    <section className="panel" id="ios">
      <PanelTitle icon={TabletSmartphone}>{text('ios')}</PanelTitle>
      <p>{text('ios.lead')}</p>
      <ol className="install-steps">
        {steps.map(({ key, more, drawing }) => (
          <li key={key}>
            {/* The same names of buttons as in the text, so there is nothing new for a reader. */}
            <div
              className="phone"
              dir="ltr"
              aria-hidden="true"
              lang={l10n.locale === 'fa' ? 'en' : undefined}
            >
              {drawing}
            </div>
            <h3>{text(key)}</h3>
            <p>
              <Marked>{text(more)}</Marked>
            </p>
          </li>
        ))}
      </ol>
      <h3>{text('ios.data')}</h3>
      <ul className="install-list">
        <li>{text('ios.data.1')}</li>
        <li>{text('ios.data.2')}</li>
        <li>{text('ios.data.3')}</li>
      </ul>
      <p>
        <a className="button" href={to('settings', l10n.locale)}>
          <Settings2 size={18} aria-hidden="true" />
          {text('settings')}
        </a>
      </p>
      <h3>{text('ios.good')}</h3>
      <ul className="install-list">
        <li>{text('ios.good.1')}</li>
        <li>{text('ios.good.2')}</li>
        <li>{text('ios.good.3')}</li>
      </ul>
    </section>
  );
}

function Android() {
  const { l10n, text, decimal } = useScience(TEXTS);
  const { url, size, sha256 } = release;
  const version = l10n.number(release.version);
  return (
    <section className="panel" id="android">
      <PanelTitle icon={Smartphone}>{text('android')}</PanelTitle>
      <div className="install-ways">
        <div>
          <h3>{text('android.app')}</h3>
          <p>{text('android.app.lead')}</p>
          <p>
            <a className="button primary" href={url}>
              <Download size={18} aria-hidden="true" />
              {text('download', { version })}
            </a>
          </p>
          <p className="hint">{text('size', { size: decimal(size / 1e6, 1) })}</p>
          <ol className="install-list">
            <li>{text('android.app.1')}</li>
            <li>
              <Marked>{text('android.app.2')}</Marked>
            </li>
            <li>{text('android.app.3')}</li>
          </ol>
          <p className="hint">{text('android.older', { version })}</p>
          <details>
            <summary>{text('checksum', { name: 'SHA-256' })}</summary>
            <code dir="ltr">{sha256}</code>
          </details>
        </div>
        <div>
          <h3>{text('android.web')}</h3>
          <ol className="install-list">
            <li>{text('android.web.1')}</li>
            <li>
              <Marked>{text('android.web.2')}</Marked>
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}

function Computer() {
  const { text } = useScience(TEXTS);
  const ways = [
    ['computer.chrome', 'computer.chrome.1', 'computer.chrome.2'],
    ['computer.safari', 'computer.safari.1', 'computer.safari.2'],
  ] as const;
  return (
    <section className="panel" id="computer">
      <PanelTitle icon={Laptop}>{text('computer')}</PanelTitle>
      <div className="install-ways">
        {ways.map(([title, ...steps]) => (
          <div key={title}>
            <h3>{text(title)}</h3>
            <ol className="install-list">
              {steps.map((step) => (
                <li key={step}>
                  <Marked>{text(step)}</Marked>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
      <p className="hint">{text('computer.data')}</p>
    </section>
  );
}

const ADDRESS = new URL(brand.url).host;

/* Simple drawings of a phone. They show where to look, and not how every version of iOS looks. */

function AddressDrawing() {
  return (
    <>
      <Page />
      <span className="phone-bar">
        <span className="phone-address" data-marked>
          {ADDRESS}
        </span>
      </span>
    </>
  );
}

function ShareDrawing() {
  return (
    <>
      <Page />
      <span className="phone-bar">
        <span className="phone-address">{ADDRESS}</span>
        <span className="phone-key">
          <Ellipsis size={16} />
        </span>
        <span className="phone-key" data-marked>
          <Share size={16} />
        </span>
      </span>
    </>
  );
}

function ListDrawing() {
  const { text } = useScience(TEXTS);
  return (
    <span className="phone-sheet">
      <span>
        {text('draw.copy')} <Copy size={15} />
      </span>
      <span>
        {text('draw.bookmark')} <BookmarkPlus size={15} />
      </span>
      <span data-marked>
        {text('draw.add')} <SquarePlus size={15} />
      </span>
    </span>
  );
}

function AddDrawing() {
  const { l10n, text } = useScience(TEXTS);
  return (
    <span className="phone-sheet">
      <span className="phone-title">
        <b data-marked>{text('draw.confirm')}</b>
      </span>
      <span className="phone-app">
        <img src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" width="34" height="34" />
        {siteName(l10n.locale)}
      </span>
      <span>
        {text('draw.webapp')} <i className="phone-switch" />
      </span>
    </span>
  );
}

const Page = () => (
  <span className="phone-page">
    <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width="30" height="32" />
  </span>
);
