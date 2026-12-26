import { useSyncExternalStore } from 'react';
import type { PersonalEvent } from '@rojan/event-engine';
import { platform } from '@platform';
import type { NotificationState } from './platform/types';

/** For notifications; the same on every page. */
export const ICON = `${import.meta.env.BASE_URL}icon-192.png`;

/**
 * Asks for the permission if events that come from a file need it. A website may only ask right after
 * a click, and it reminds inside the app anyway.
 */
export function askForReminders(events: readonly PersonalEvent[]): void {
  const { plan, state, request } = platform.notifier;
  if (plan && state() !== 'granted' && events.some(({ reminders }) => reminders?.length)) {
    void request();
  }
}

export const useNotificationState = (): NotificationState =>
  useSyncExternalStore(platform.notifier.subscribe, platform.notifier.state);
