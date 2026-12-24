import { platform } from '@platform';
import { AlarmClock, Maximize, Music, X } from 'lucide-react';
import type { MessageKey } from '@rojan/localization';
import { useCallback, useEffect, useState } from 'react';
import { useApp } from './context';
import type { AlarmState } from './platform/types';

/** Shown once an alarm is chosen: the recording, what Android still has to allow, and a test. */
export function AlarmOptions({ azan, allowed }: { azan: boolean; allowed: boolean }) {
  const { l10n } = useApp();
  const alarms = platform.prayerAlerts!;
  const [state, setState] = useState<AlarmState>();
  const [message, setMessage] = useState<MessageKey>();
  const load = useCallback(
    () => alarms.state().then(setState, () => setMessage('prayer.alarm.failed')),
    [alarms],
  );
  useEffect(() => {
    const refresh = () => void load();
    refresh();
    // The user may come back from the settings of Android.
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, [load]);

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
          <p>
            {state.azan === undefined
              ? l10n.text('prayer.alarm.none')
              : l10n.text('prayer.alarm.azan', { name: `\u2068${state.azan}\u2069` })}
          </p>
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
