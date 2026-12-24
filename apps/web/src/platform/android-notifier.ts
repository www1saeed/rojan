import { LocalNotifications } from '@capacitor/local-notifications';
import { planDifference } from './planned';
import type { NotificationState, Notifier } from './types';

const CHANNEL = 'reminders';
const HIGH = 4;

// Android answers asynchronously, the interface asks synchronously.
let current: NotificationState = 'default';
const listeners = new Set<() => void>();
const update = ({ display }: { display: string }) => {
  const next = display === 'granted' || display === 'denied' ? display : 'default';
  if (next === current) return;
  current = next;
  for (const listener of listeners) listener();
};
const refresh = () => void LocalNotifications.checkPermissions().then(update, () => undefined);

let queue: Promise<void> = Promise.resolve();

export const androidNotifier: Notifier = {
  state: () => current,
  subscribe(listener) {
    if (listeners.size === 0) {
      refresh();
      document.addEventListener('visibilitychange', refresh);
    }
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) document.removeEventListener('visibilitychange', refresh);
    };
  },
  async request() {
    update(await LocalNotifications.requestPermissions());
  },
  // Planned reminders appear by themselves, also while the app is open.
  show: () => Promise.resolve(),
  plan(reminders, channel) {
    const run = async () => {
      const { notifications } = await LocalNotifications.getPending();
      const { cancel, add } = planDifference(
        notifications.map(({ id }) => id),
        reminders,
      );
      if (cancel.length > 0) {
        await LocalNotifications.cancel({ notifications: cancel.map((id) => ({ id })) });
      }
      if (add.size === 0) return;
      await LocalNotifications.createChannel({ id: CHANNEL, name: channel, importance: HIGH });
      await LocalNotifications.schedule({
        notifications: [...add].map(([id, { title, body, at, day }]) => ({
          id,
          title,
          body,
          channelId: CHANNEL,
          schedule: { at: new Date(at), allowWhileIdle: true },
          extra: { day },
        })),
      });
    };
    // One after the other, so that two plans do not mix.
    const result = queue.then(run);
    queue = result.catch(() => undefined);
    return result;
  },
  onOpen(listener) {
    const handle = LocalNotifications.addListener(
      'localNotificationActionPerformed',
      ({ notification }) => {
        const day: unknown = notification.extra?.day;
        if (typeof day === 'number') listener(day);
      },
    );
    return () => void handle.then((h) => h.remove());
  },
};
