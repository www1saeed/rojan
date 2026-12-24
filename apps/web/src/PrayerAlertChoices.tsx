import { prayerNames, type PrayerName } from '@rojan/prayer-times';
import { useApp } from './context';
import { useNotificationState } from './notification-state';
import { AlarmOptions } from './AlarmOptions';
import { withAlert } from './prayer-alerts';
import { ReminderStatus } from './ReminderStatus';
import {
  ALERT_KINDS,
  ALERT_MINUTES,
  type AlertKind,
  type PrayerAlert,
  type Settings,
} from './settings';

/** What happens at each prayer time and before it. */
export function PrayerAlertChoices(props: { onChange: (change: Partial<Settings>) => void }) {
  const { l10n, settings } = useApp();
  const { prayerAlerts, prayerMethod } = settings;
  const state = useNotificationState();
  const change = (name: PrayerName, alert: Partial<PrayerAlert>) =>
    props.onChange({ prayerAlerts: withAlert(prayerAlerts, name, alert) });
  const names = prayerNames(prayerMethod);
  const kinds = names.map((name) => prayerAlerts[name]?.kind);
  return (
    <>
      <h3>{l10n.text('prayer.alert.heading')}</h3>
      <p className="hint">{l10n.text('prayer.alert.hint')}</p>
      {names.map((name) => {
        const { kind = 'off', before = 0 } = prayerAlerts[name] ?? {};
        const label = l10n.text(`prayer.${name}`);
        return (
          <div key={name} className="setting prayer-alert">
            <span aria-hidden="true">{label}</span>
            <select
              aria-label={label}
              value={kind}
              onChange={(e) => change(name, { kind: e.target.value as AlertKind })}
            >
              {ALERT_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {l10n.text(`prayer.alert.kind.${kind}`)}
                </option>
              ))}
            </select>
            <select
              aria-label={l10n.text('prayer.alert.before', { name: label })}
              value={before}
              onChange={(e) => {
                const before = ALERT_MINUTES.find((minutes) => minutes === Number(e.target.value));
                change(name, { before: before ?? 0 });
              }}
            >
              {ALERT_MINUTES.map((minutes) => (
                <option key={minutes} value={minutes}>
                  {minutes === 0
                    ? l10n.text('prayer.alert.before.0')
                    : l10n.text('prayer.alert.before.some', { minutes })}
                </option>
              ))}
            </select>
          </div>
        );
      })}
      {names.some((name) => prayerAlerts[name]) && state !== 'granted' && <ReminderStatus />}
      {kinds.includes('alarm') || kinds.includes('azan') ? (
        <AlarmOptions azan={kinds.includes('azan')} allowed={state === 'granted'} />
      ) : null}
    </>
  );
}
