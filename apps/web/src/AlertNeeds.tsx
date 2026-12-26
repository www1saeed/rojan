import { platform } from '@platform';
import { BatteryWarning } from 'lucide-react';
import { useAlarmState } from './alarm-state';
import { AlarmOptions } from './AlarmOptions';
import { useApp } from './context';
import { useNotificationState } from './notification-state';
import { ReminderStatus } from './ReminderStatus';
import type { AlertKind } from './settings';

/** What the chosen alerts still need from the system or the user. */
export function AlertNeeds({ kinds }: { kinds: readonly (AlertKind | undefined)[] }) {
  const { l10n } = useApp();
  const state = useNotificationState();
  const { state: alarm, load } = useAlarmState();
  return (
    <>
      {state !== 'granted' && <ReminderStatus />}
      {alarm?.battery && (
        <div>
          <p className={alarm.battery === 'restricted' ? undefined : 'hint'}>
            {l10n.text(`prayer.battery.${alarm.battery}`)}
          </p>
          <button type="button" onClick={() => void platform.prayerAlerts?.openBattery()}>
            <BatteryWarning size={18} aria-hidden="true" />
            {l10n.text('prayer.battery.open')}
          </button>
        </div>
      )}
      {platform.prayerAlerts && (kinds.includes('alarm') || kinds.includes('azan')) ? (
        <AlarmOptions
          azan={kinds.includes('azan')}
          allowed={state === 'granted'}
          state={alarm}
          load={load}
        />
      ) : null}
    </>
  );
}
