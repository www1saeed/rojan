import {
  occurrencesBetween,
  remindersBetween,
  type PersonalEvent,
  type PersonalOccurrence,
} from '@rojan/event-engine';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { engine } from './calendar';
import { showNotification } from './notifications';
import type { OpenReminder, ReminderLog } from './storage/reminder-log';

const CHECK_INTERVAL = 30_000;
/** Older reminders only appear in the app, for example after a night without it. */
const NOTIFY_WITHIN = 60 * 60_000;

interface Options {
  readonly log: ReminderLog;
  readonly events: readonly PersonalEvent[];
  /** False until the events are loaded; checking earlier would lose reminders. */
  readonly ready: boolean;
  readonly zone: string;
  readonly describe: (occurrence: PersonalOccurrence) => string;
}

export interface Reminders {
  readonly open: readonly PersonalOccurrence[];
  dismiss(eventIds: readonly string[]): void;
}

/** Reminds while the app is open. A web app without a server cannot do so when it is closed. */
export function useReminders({ log, events, ready, zone, describe }: Options): Reminders {
  const [stored, setStored] = useState<readonly OpenReminder[]>([]);

  useEffect(() => {
    const load = () => void log.open().then(setStored, () => undefined);
    load();
    return log.subscribe(load);
  }, [log]);

  const find = useCallback(
    ({ eventId, step, day }: OpenReminder): PersonalOccurrence | undefined => {
      const event = events.find(({ id }) => id === eventId);
      return (
        event && occurrencesBetween(engine, [event], day, day, zone).find((o) => o.step === step)
      );
    },
    [events, zone],
  );

  useEffect(() => {
    if (!ready) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    const check = async () => {
      clearTimeout(timer);
      const now = Date.now();
      try {
        const due = await log.claim(now, (after) =>
          remindersBetween(engine, events, after, now, zone).map(({ occurrence, at }) => ({
            eventId: occurrence.event.id,
            step: occurrence.step,
            day: occurrence.firstDay,
            at,
          })),
        );
        for (const reminder of due) {
          const occurrence = find(reminder);
          if (!occurrence || now - reminder.at > NOTIFY_WITHIN) continue;
          await showNotification(occurrence.event.title, {
            body: describe(occurrence),
            icon: './icon-192.png',
            // One tag per reminder: a notification that replaces another one makes no sound.
            tag: `${reminder.eventId}:${reminder.at}`,
          });
        }
      } catch {
        // The storage is not available; the next check tries again.
      }
      if (stopped) return;
      const [next] = remindersBetween(engine, events, now, now + CHECK_INTERVAL, zone);
      clearTimeout(timer);
      timer = setTimeout(
        () => void check(),
        next ? Math.max(0, next.at - Date.now()) : CHECK_INTERVAL,
      );
    };
    const onVisible = () => void check();
    void check();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [log, events, ready, zone, find, describe]);

  const open = useMemo(
    () =>
      [...stored]
        .sort((a, b) => a.at - b.at)
        // Deleted and moved events need no reminder any more.
        .flatMap((reminder) => find(reminder) ?? []),
    [stored, find],
  );
  const dismiss = useCallback(
    (ids: readonly string[]) => void log.dismiss(ids).catch(() => undefined),
    [log],
  );
  return { open, dismiss };
}
