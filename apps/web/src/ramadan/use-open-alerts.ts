import type { DayNumber } from '@rojan/calendar-core';
import { platform } from '@platform';
import { useEffect, useRef } from 'react';
import { ICON } from '../notification-state';
import type { Settings } from '../settings';
import { fastingAlerts } from './alerts';

/** Browsers cannot wait longer than about 24 days, and a computer may sleep in between. */
const CHECK = 30_000;

/** Reminds of Sahar and Iftar while the page is open, where the system cannot do it by itself. */
export function useOpenAlerts(settings: Settings, today: DayNumber): void {
  /** Outlives a change of the settings, so that nothing in between gets lost. */
  const last = useRef(0);
  useEffect(() => {
    if (platform.prayerAlerts) return;
    const alerts = fastingAlerts(settings, today);
    if (alerts.length === 0) {
      last.current = 0;
      return;
    }
    last.current ||= Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      for (const { at, until, title, body, id } of alerts) {
        if (at <= last.current || at > now || until < now) continue;
        void platform.notifier.show(title, { body, icon: ICON, tag: `${id}:${at}` });
      }
      last.current = now;
    }, CHECK);
    return () => clearInterval(timer);
  }, [settings, today]);
}
