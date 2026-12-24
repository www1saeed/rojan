import { BellRing } from 'lucide-react';
import { useApp } from './context';
import { platform } from '@platform';
import { useNotificationState } from './notification-state';

/** Says honestly what reminders can do here, and lets the user allow notifications. */
export function ReminderStatus() {
  const { l10n } = useApp();
  const state = useNotificationState();
  const texts = platform.texts.reminders;
  return (
    <div className="reminder-status">
      <p className="hint">{l10n.text(texts.limit)}</p>
      {state === 'granted' ? null : state === 'default' ? (
        <button type="button" onClick={() => void platform.notifier.request()}>
          <BellRing size={18} aria-hidden="true" />
          {l10n.text('reminders.allow')}
        </button>
      ) : (
        <p className="hint">{l10n.text(texts[state])}</p>
      )}
    </div>
  );
}
