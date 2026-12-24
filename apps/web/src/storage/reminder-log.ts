import { lazyDatabase } from './database';

const WEEK = 7 * 86_400_000;

/** A reminder that was due. It stays open until the user dismisses it. */
export interface OpenReminder {
  readonly eventId: string;
  readonly step: number;
  /** First day of the occurrence. */
  readonly day: number;
  readonly at: number;
}

export interface ReminderLog {
  /**
   * Finds what became due since the last call from any tab, or since a week ago at most, and stores
   * it as open. Exactly one tab gets each reminder. Only the newest one per event is kept.
   */
  claim(now: number, find: (after: number) => readonly OpenReminder[]): Promise<OpenReminder[]>;
  open(): Promise<OpenReminder[]>;
  dismiss(eventIds: readonly string[]): Promise<void>;
  /** Calls back when the open reminders changed, in this tab or another. */
  subscribe(listener: () => void): () => void;
}

/** What a claim stores and removes; "until" is the time of the last one, if there was one. */
export function planClaim(
  stored: readonly OpenReminder[],
  until: number | undefined,
  now: number,
  find: (after: number) => readonly OpenReminder[],
): { due: OpenReminder[]; expired: string[] } {
  const newest = new Map<string, OpenReminder>();
  for (const reminder of find(Math.max(Math.min(until ?? now, now), now - WEEK))) {
    const known = newest.get(reminder.eventId);
    if (!known || known.at < reminder.at) newest.set(reminder.eventId, reminder);
  }
  const expired = stored.filter(({ at }) => at < now - WEEK).map(({ eventId }) => eventId);
  return { due: [...newest.values()], expired };
}

export function createReminderLog(name: string, database = lazyDatabase(name)): ReminderLog {
  const channel = new BroadcastChannel(`${name}.reminders`);
  const listeners = new Set<() => void>();
  const changed = () => {
    channel.postMessage(null);
    for (const listener of listeners) listener();
  };

  return {
    async claim(now, find) {
      // One transaction, so that two tabs cannot claim the same span of time.
      const transaction = (await database()).transaction(['device', 'reminders'], 'readwrite');
      const device = transaction.objectStore('device');
      const reminders = transaction.objectStore('reminders');
      const until = (await device.get('remindedUntil')) as number | undefined;
      void device.put(now, 'remindedUntil');

      const stored = (await reminders.getAll()) as OpenReminder[];
      const { due, expired } = planClaim(stored, until, now, find);
      for (const id of expired) void reminders.delete(id);
      for (const reminder of due) void reminders.put(reminder);
      await transaction.done;
      if (due.length > 0 || expired.length > 0) changed();
      return due;
    },

    open: async () => (await database()).getAll('reminders') as Promise<OpenReminder[]>,

    async dismiss(eventIds) {
      const transaction = (await database()).transaction('reminders', 'readwrite');
      for (const id of eventIds) void transaction.store.delete(id);
      await transaction.done;
      changed();
    },

    subscribe(listener) {
      listeners.add(listener);
      channel.addEventListener('message', listener);
      return () => {
        listeners.delete(listener);
        channel.removeEventListener('message', listener);
      };
    },
  };
}
