import { platform } from '@platform';
import {
  CalendarArrowDown,
  CalendarHeart,
  CalendarPlus,
  Copy,
  Download,
  Info,
  Laptop,
  MonitorSmartphone,
  Rss,
  Share2,
} from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../context';
import { useFiles } from '../files';
import '../install/install.css';
import { Marked } from '../Marked';
import { PanelTitle } from '../PanelTitle';
import { CALENDAR_YEARS, to } from '../pages/addresses';
import { useScience } from '../science/use-science';
import '../science/sky.css';
import { wantedYear } from '../year/model';
import { holidayAddress, holidayFile } from './holiday-file';
import './subscribe.css';
import { TEXTS } from './texts';

const GUIDES = [
  { id: 'google', icon: CalendarPlus },
  { id: 'apple', icon: MonitorSmartphone },
  { id: 'outlook', icon: Laptop },
] as const;
const STEPS = [1, 2, 3] as const;
const GOOD = [1, 2, 3, 4, 5] as const;

/** The public holidays for the calendars of others: an address to subscribe to, or a file. */
export default function SubscribeView() {
  const { today } = useApp();
  const { l10n, text } = useScience(TEXTS);
  const { locale } = l10n;
  const address = holidayAddress(locale);
  const [copied, setCopied] = useState<'copied' | 'copy.failed'>();
  const { save, share, problem } = useFiles();
  const file = () => ({
    name: `iran-holidays-${locale}.ics`,
    text: holidayFile(locale, Date.now()),
    type: 'text/calendar',
  });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied('copied');
    } catch {
      setCopied('copy.failed');
    }
  };
  const year = wantedYear(today);
  return (
    <article className="install">
      <section className="sky install-hero">
        <h1>{text('title')}</h1>
        <p>{text('lead')}</p>
      </section>
      <section className="panel subscribe">
        <PanelTitle icon={Rss}>{text('subscribe')}</PanelTitle>
        <p>{text('subscribe.lead')}</p>
        <label>
          <span>{text('address')}</span>
          <input dir="ltr" readOnly value={address} onFocus={(e) => e.target.select()} />
        </label>
        <p className="subscribe-buttons">
          <button type="button" className="primary" onClick={() => void copy()}>
            <Copy size={18} aria-hidden="true" />
            {text('copy')}
          </button>
          {/* The app for Android has no calendar to hand it to: that of Google cannot subscribe. */}
          {platform.install && (
            <a className="button-like" href={address.replace(/^https?:/, 'webcal:')}>
              <CalendarArrowDown size={18} aria-hidden="true" />
              {text('open')}
            </a>
          )}
        </p>
        <p role="status">{copied && text(copied)}</p>
        {platform.install && <p className="hint">{text('open.hint')}</p>}
      </section>
      {GUIDES.map(({ id, icon }) => (
        <section key={id} className="panel" id={id}>
          <PanelTitle icon={icon}>{text(id)}</PanelTitle>
          <ol className="install-list">
            {STEPS.map((step) => (
              <li key={step}>
                <Marked>{text(`${id}.${step}`)}</Marked>
              </li>
            ))}
          </ol>
          <p className="hint">{text(`${id}.more`)}</p>
        </section>
      ))}
      <section className="panel subscribe">
        <PanelTitle icon={Download}>{text('file')}</PanelTitle>
        <p>{text('file.lead')}</p>
        <p className="subscribe-buttons">
          <button type="button" onClick={() => save(file())}>
            <Download size={18} aria-hidden="true" />
            {text('save')}
          </button>
          {share && (
            <button type="button" onClick={() => share(file())}>
              <Share2 size={18} aria-hidden="true" />
              {l10n.text('file.share')}
            </button>
          )}
        </p>
        <p role="alert" className="error">
          {problem}
        </p>
      </section>
      <section className="panel">
        <PanelTitle icon={Info}>{text('good')}</PanelTitle>
        <ul className="install-list">
          {GOOD.map((item) => (
            <li key={item}>
              {text(`good.${item}`, { first: CALENDAR_YEARS[0]!, last: CALENDAR_YEARS.at(-1)! })}
            </li>
          ))}
        </ul>
        <p>
          <a className="button-like" href={to(`calendar/${year}`, locale)}>
            <CalendarHeart size={18} aria-hidden="true" />
            {text('calendar', { year })}
          </a>
        </p>
      </section>
    </article>
  );
}
