import { platform } from '@platform';
import { MonitorSmartphone, X } from 'lucide-react';
import { useApp } from '../context';
import { IconButton } from '../IconButton';
import { to } from '../pages/addresses';
import type { Settings } from '../settings';
import './notice.css';

/** Above the month on a phone or tablet, until Rojan is on its home screen or the user hides it. */
export function InstallNotice({ onChange }: { onChange: (change: Partial<Settings>) => void }) {
  const { l10n, settings } = useApp();
  const device = platform.install?.device();
  if (settings.installHidden || !device || device === 'computer') return null;
  if (platform.install?.installed()) return null;
  return (
    <section className="install-notice" aria-label={l10n.text('view.install')}>
      <MonitorSmartphone size={22} aria-hidden="true" />
      <p>
        {l10n.text(`install.notice.${device}`)}{' '}
        <a href={to('install', l10n.locale)}>{l10n.text('install.how')}</a>
      </p>
      <IconButton
        icon={X}
        label={l10n.text('dismiss')}
        onClick={() => onChange({ installHidden: true })}
      />
    </section>
  );
}
