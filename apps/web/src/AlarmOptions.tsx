import { platform } from '@platform';
import { AlarmClock, Maximize, Music, X } from 'lucide-react';
import type { MessageKey } from '@rojan/localization';
import { useState } from 'react';
import { Choice } from './Choice';
import { useApp } from './context';
import type { AlarmState } from './platform/types';
import { AZANS } from './settings';

/** Shown once an alarm is chosen: the recording, what Android still has to allow, and a test. */
export function AlarmOptions(props: {
  azan: boolean;
  allowed: boolean;
  state: AlarmState | undefined;
  load: () => Promise<void>;
}) {
  const { azan, allowed, state, load } = props;
  const { l10n, settings, changeSettings } = useApp();
  const alarms = platform.prayerAlerts!;
  const [message, setMessage] = useState<MessageKey>();

  const choose = async () => {
    setMessage(undefined);
    await alarms.chooseAzan().catch(() => setMessage('prayer.alarm.failed'));
    await load();
  };
  const test = async () => {
    await alarms.test({
      kind: azan ? 'azan' : 'alarm',
      title: l10n.text('prayer.alarm.title'),
      body: l10n.text('prayer.title'),
    });
    setMessage('prayer.alarm.tested');
  };
  return (
    <>
      <p className="hint">{l10n.text('prayer.alarm.hint')}</p>
      {azan && state && (
        <div>
          {state.azan === undefined ? (
            <>
              <Choice
                label={l10n.text('prayer.alarm.version')}
                value={settings.azan}
                options={AZANS}
                name={(azan) => l10n.text(`prayer.alarm.version.${azan}`)}
                onChange={(azan) => changeSettings({ azan })}
              />
              <p className="hint">{l10n.text(`prayer.alarm.by.${settings.azan}`)}</p>
            </>
          ) : (
            <p>{l10n.text('prayer.alarm.azan', { name: `\u2068${state.azan}\u2069` })}</p>
          )}
          <button type="button" onClick={() => void choose()}>
            <Music size={18} aria-hidden="true" />
            {l10n.text('prayer.alarm.choose')}
          </button>{' '}
          {state.azan !== undefined && (
            <button type="button" onClick={() => void alarms.removeAzan().then(load)}>
              <X size={18} aria-hidden="true" />
              {l10n.text('prayer.alarm.remove')}
            </button>
          )}
        </div>
      )}
      {state?.fullScreen === false && (
        <div>
          <p className="hint">{l10n.text('prayer.alarm.full')}</p>
          <button type="button" onClick={() => void alarms.allowFullScreen()}>
            <Maximize size={18} aria-hidden="true" />
            {l10n.text('prayer.alarm.allow')}
          </button>
        </div>
      )}
      {allowed && (
        <div>
          <button type="button" onClick={() => void test()}>
            <AlarmClock size={18} aria-hidden="true" />
            {l10n.text('prayer.alarm.test')}
          </button>
        </div>
      )}
      <p role="status">{message && l10n.text(message)}</p>
    </>
  );
}
