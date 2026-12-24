import { LOCALE_NAMES, LOCALES, type Locale } from '@rojan/localization';
import { Globe } from 'lucide-react';
import brand from '../../../config/brand.json';
import { useApp } from './context';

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
        <span aria-hidden="true"> · </span>
        <a href={url} target="_blank" rel="noopener">
          <bdi>{new URL(url).hostname}</bdi>
        </a>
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
