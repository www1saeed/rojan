import { platform } from '@platform';
import { useCallback, useEffect, useState } from 'react';
import type { AlarmState } from './platform/types';

/** What the system allows for alerts, and a function to ask again. */
export function useAlarmState() {
  const [state, setState] = useState<AlarmState>();
  const load = useCallback(
    async () => setState(await platform.prayerAlerts?.state().catch(() => undefined)),
    [],
  );
  useEffect(() => {
    const refresh = () => void load();
    refresh();
    // The user may come back from the settings of the system.
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, [load]);
  return { state, load };
}
