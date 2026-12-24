import { BellRing } from 'lucide-react';
import { useApp } from './context';
import { requestNotifications, useNotificationState } from './notifications';

/** Says honestly what reminders can do in a browser, and lets the user allow notifications. */
export function ReminderStatus() {
  const { l10n } = useApp();
  const state = useNotificationState();
  return (
    <div className="reminder-status">
      <p className="hint">{l10n.text('reminders.limit')}</p>
      {state === 'granted' ? null : state === 'default' ? (
        <button type="button" onClick={() => void requestNotifications()}>
          <BellRing size={18} aria-hidden="true" />
          {l10n.text('reminders.allow')}
        </button>
      ) : (
        <p className="hint">{l10n.text(`reminders.${state}`)}</p>
      )}
    </div>
  );
}
