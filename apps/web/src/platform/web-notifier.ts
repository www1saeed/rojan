import type { NotificationState, Notifier } from './types';

const state = (): NotificationState =>
  'Notification' in window ? Notification.permission : 'unsupported';

const listeners = new Set<() => void>();

/** Never fails, so that one notification cannot hold up others. The app shows the reminder anyway. */
async function show(title: string, options: NotificationOptions): Promise<void> {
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

export const webNotifier: Notifier = {
  state,
  subscribe(listener) {
    listeners.add(listener);
    // The permission can change in the settings of the browser.
    document.addEventListener('visibilitychange', listener);
    return () => {
      listeners.delete(listener);
      document.removeEventListener('visibilitychange', listener);
    };
  },
  async request() {
    if (state() !== 'default') return;
    await Notification.requestPermission();
    for (const listener of listeners) listener();
  },
  show,
};
