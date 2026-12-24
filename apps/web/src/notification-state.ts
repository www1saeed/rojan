import { useSyncExternalStore } from 'react';
import type { PersonalEvent } from '@rojan/event-engine';
import { platform } from '@platform';
import type { NotificationState } from './platform/types';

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
