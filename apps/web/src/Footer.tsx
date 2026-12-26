import { LOCALE_NAMES, LOCALES, type Locale } from '@rojan/localization';
import { platform } from '@platform';
import { Globe } from 'lucide-react';
import brand from '../../../config/brand.json';
import { useApp } from './context';
import { to } from './pages/addresses';

export function Footer({ onLocale }: { onLocale: (locale: Locale) => void }) {
  const { l10n } = useApp();
  const { url, name, nativeName } = brand.author;
  return (
    <footer className="app-footer">
      <p>
        {l10n.text('footer.by')}{' '}
        <a href={url} target="_blank" rel="noopener">
          {l10n.locale === 'fa' ? nativeName : name}
        </a>
        {' · '}
        <a href={to('about', l10n.locale)}>{l10n.text('footer.about')}</a>
        {platform.install && (
          <>
            {' · '}
            <a href={to('install', l10n.locale)}>{l10n.text('view.install')}</a>
          </>
        )}
      </p>
      <div className="languages" role="group" aria-label={l10n.text('footer.languages')}>
        <Globe size={16} aria-hidden="true" />
        {LOCALES.map((locale) => (
          <button
            key={locale}
            type="button"
            className="quiet"
            lang={locale}
            aria-pressed={locale === l10n.locale}
            onClick={() => onLocale(locale)}
          >
            {LOCALE_NAMES[locale]}
          </button>
        ))}
      </div>
    </footer>
  );
}
