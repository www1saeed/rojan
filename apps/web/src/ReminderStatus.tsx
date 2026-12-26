import { BellRing } from 'lucide-react';
import { useApp } from './context';
import { platform } from '@platform';
import { to } from './pages/addresses';
import { useNotificationState } from './notification-state';

/** Says honestly what reminders can do here, and lets the user allow notifications. */
export function ReminderStatus() {
  const { l10n } = useApp();
  const state = useNotificationState();
  const texts = platform.texts.reminders;
  const { install } = platform;
  // There, only apps on the home screen may show notifications.
  const needsApp = state === 'unsupported' && install?.device() === 'ios' && !install.installed();
  return (
    <div className="reminder-status">
      <p className="hint">{l10n.text(texts.limit)}</p>
      {state === 'granted' ? null : state === 'default' ? (
        <button type="button" onClick={() => void platform.notifier.request()}>
          <BellRing size={18} aria-hidden="true" />
          {l10n.text('reminders.allow')}
        </button>
      ) : needsApp ? (
        <p className="hint">
          {l10n.text('reminders.unsupported.ios')}{' '}
          <a href={to('install', l10n.locale)}>{l10n.text('install.how')}</a>
        </p>
      ) : (
        <p className="hint">{l10n.text(texts[state])}</p>
      )}
    </div>
  );
}
