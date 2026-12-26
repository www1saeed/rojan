import type { DayNumber } from '@rojan/calendar-core';
import { platform } from '@platform';
import { useEffect } from 'react';
import type { Settings } from '../settings';
import { fastingAlerts } from './alerts';

/** Browsers cannot wait longer than about 24 days, and a computer may sleep in between. */
const CHECK = 30_000;

/** Reminds of Sahar and Iftar while the page is open, where the system cannot do it by itself. */
export function useOpenAlerts(settings: Settings, today: DayNumber): void {
  useEffect(() => {
    if (platform.prayerAlerts) return;
    const alerts = fastingAlerts(settings, today);
    if (alerts.length === 0) return;
    let last = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      for (const { at, until, title, body, id } of alerts) {
        if (at <= last || at > now || until < now) continue;
        void platform.notifier.show(title, { body, icon: './icon-192.png', tag: `${id}:${at}` });
      }
      last = now;
    }, CHECK);
    return () => clearInterval(timer);
  }, [settings, today]);
}
