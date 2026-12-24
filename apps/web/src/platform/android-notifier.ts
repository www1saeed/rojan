import { LocalNotifications } from '@capacitor/local-notifications';
import { comparePlan } from './planned';
import type { NotificationState, Notifier } from './types';

const CHANNEL = 'reminders';
const HIGH = 4;

// Android answers asynchronously, the interface asks synchronously.
let current: NotificationState = 'default';
/** Without the permission, Android sets no alarm, but the plugin still lists the reminder. */
let withoutAlarm = false;
const listeners = new Set<() => void>();
const update = ({ display }: { display: string }) => {
  const next = display === 'granted' || display === 'denied' ? display : 'default';
  if (next !== 'granted') withoutAlarm = true;
  if (next === current) return;
  current = next;
  for (const listener of listeners) listener();
};
const refresh = () => void LocalNotifications.checkPermissions().then(update, () => undefined);

let queue: Promise<unknown> = Promise.resolve();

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
      const visible = await LocalNotifications.getDeliveredNotifications();
      const again = withoutAlarm;
      const { add, cancel, forget, missed } = comparePlan(
        notifications.map(({ id, extra }) => ({ id, eventId: extra?.eventId, at: extra?.at })),
        new Set(visible.notifications.map(({ id }) => id)),
        reminders,
        Date.now(),
        again,
      );
      if (cancel.length > 0) {
        await LocalNotifications.cancel({ notifications: cancel.map((id) => ({ id })) });
      }
      if (forget.length > 0) {
        await LocalNotifications.removeDeliveredNotificationsById({ ids: forget });
      }
      if (add.size > 0) {
        await LocalNotifications.createChannel({ id: CHANNEL, name: channel, importance: HIGH });
        // Asking for an exact time without the permission would open the settings of Android.
        const { exact_alarm } = await LocalNotifications.checkExactNotificationSetting();
        await LocalNotifications.schedule({
          notifications: [...add].map(([id, { eventId, title, body, at, day }]) => ({
            id,
            title,
            body,
            channelId: CHANNEL,
            isExactNotification: exact_alarm === 'granted',
            schedule: { at: new Date(at), allowWhileIdle: true },
            extra: { eventId, at, day },
          })),
        });
      }
      if (again) withoutAlarm = false;
      return missed;
    };
    // One after the other, so that two plans do not mix.
    const result = queue.then(run);
    queue = result.catch(() => undefined);
    return result;
  },
  forget(eventIds) {
    const run = async () => {
      const { notifications } = await LocalNotifications.getPending();
      const ids = notifications
        .filter(({ extra }) => eventIds.includes(extra?.eventId) && extra.at <= Date.now())
        .map(({ id }) => id);
      if (ids.length > 0) await LocalNotifications.removeDeliveredNotificationsById({ ids });
    };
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
