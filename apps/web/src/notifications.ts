import { useSyncExternalStore } from 'react';

export type NotificationState = NotificationPermission | 'unsupported';

const state = (): NotificationState =>
  'Notification' in window ? Notification.permission : 'unsupported';

const listeners = new Set<() => void>();

/** Asks once; browsers want this to happen on a click. */
export async function requestNotifications(): Promise<void> {
  if (state() !== 'default') return;
  await Notification.requestPermission();
  for (const listener of listeners) listener();
}

export const useNotificationState = (): NotificationState =>
  useSyncExternalStore((listener) => {
    listeners.add(listener);
    // The permission can change in the settings of the browser.
    document.addEventListener('visibilitychange', listener);
    return () => {
      listeners.delete(listener);
      document.removeEventListener('visibilitychange', listener);
    };
  }, state);

/** Never fails, so that one notification cannot hold up others. The app shows the reminder anyway. */
export async function showNotification(title: string, options: NotificationOptions): Promise<void> {
  if (state() !== 'granted') return;
  try {
    // Android allows notifications only through the service worker, which has to be active.
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration?.active) await registration.showNotification(title, options);
    else new Notification(title, options);
  } catch {
    // The browser refused this one.
  }
}
