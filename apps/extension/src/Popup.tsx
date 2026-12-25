import { direction, type MessageKey } from '@rojan/localization';
import { ArrowLeftRight, CalendarDays, ExternalLink, SlidersHorizontal } from 'lucide-react';
import { useLayoutEffect, useState } from 'react';
import brand from '../../../config/brand.json';
import { PopupContext } from './context';
import { Converter } from './Converter';
import { dayAt } from './days';
import { localizers } from './localizers';
import { zoneOf, type Settings } from './settings';
import { SettingsForm } from './SettingsForm';
import { saveSettings } from './storage';
import { Today } from './Today';

const VIEWS = [
  { name: 'today', label: 'nav.today', Icon: CalendarDays, Content: Today },
  { name: 'converter', label: 'view.converter', Icon: ArrowLeftRight, Content: Converter },
  { name: 'settings', label: 'view.settings', Icon: SlidersHorizontal, Content: SettingsForm },
] as const satisfies readonly { label: MessageKey; [key: string]: unknown }[];

export function Popup({ initial, now }: { initial: Settings; now: Date }) {
  const [settings, setSettings] = useState(initial);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<(typeof VIEWS)[number]['name']>('today');
  const { locale } = settings;
  const { l10n, l10nFor } = localizers(settings);
  const { Content } = VIEWS.find(({ name }) => name === view)!;

  const change = (next: Settings) => {
    setSettings(next);
    void saveSettings(next).then((saved) => setFailed(!saved));
  };

  useLayoutEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = direction(locale);
  }, [locale]);

  return (
    <PopupContext value={{ settings, change, l10n, l10nFor, today: dayAt(now, zoneOf(settings)) }}>
      <header>
        <div className="brand">
          <img src="./icons/48.png" alt="" width="26" height="26" />
          <strong>{locale === 'fa' ? brand.nativeName : brand.name}</strong>
          <a href={`${brand.url}/${locale === 'fa' ? '' : `${locale}/`}`} target="_blank">
            {l10n.text('extension.open')}
            <ExternalLink size={14} aria-hidden="true" />
          </a>
        </div>
        <nav aria-label={l10n.text('nav.views')}>
          {VIEWS.map(({ name, label, Icon }) => (
            <button
              key={name}
              type="button"
              aria-current={name === view ? 'page' : undefined}
              onClick={() => setView(name)}
            >
              <Icon size={16} aria-hidden="true" />
              {l10n.text(label)}
            </button>
          ))}
        </nav>
      </header>
      {/* Scrolls, so the keyboard has to reach it. Each view begins at its top. */}
      <main key={view} tabIndex={0}>
        {failed && (
          <p role="alert" className="error">
            {l10n.text('app.storage')}
          </p>
        )}
        <Content />
      </main>
    </PopupContext>
  );
}
