import { direction } from '@rojan/localization';
import { ExternalLink } from 'lucide-react';
import { useLayoutEffect } from 'react';
import brand from '../../../config/brand.json';
import { localizers, PopupContext } from './context';
import { dayAt } from './days';
import type { Settings } from './settings';
import { Today } from './Today';

export function Popup({ settings, now }: { settings: Settings; now: Date }) {
  const { locale } = settings;
  const { l10n, l10nFor } = localizers(settings);

  useLayoutEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = direction(locale);
  }, [locale]);

  return (
    <PopupContext value={{ settings, l10n, l10nFor, today: dayAt(now) }}>
      <header>
        <img src="./icons/48.png" alt="" width="26" height="26" />
        <strong>{locale === 'fa' ? brand.nativeName : brand.name}</strong>
        <a href={`${brand.url}/${locale === 'fa' ? '' : `${locale}/`}`} target="_blank">
          {l10n.text('extension.open')}
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      </header>
      {/* Scrolls, so the keyboard has to reach it. */}
      <main tabIndex={0}>
        <Today />
      </main>
    </PopupContext>
  );
}
