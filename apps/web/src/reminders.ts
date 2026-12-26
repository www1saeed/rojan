import {
  dayToIso,
  occurrencesBetween,
  remindersBetween,
  type PersonalEvent,
  type PersonalOccurrence,
} from '@rojan/event-engine';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { engine } from './calendar';
import { platform } from '@platform';
import { ICON, useNotificationState } from './notification-state';
import type { PlannedReminder } from './platform/planned';
import { isRemindedOf, isTaskEvent } from './tasks/model';
import type { OpenReminder, ReminderLog } from './storage/reminder-log';

const CHECK_INTERVAL = 30_000;
/** Older reminders only appear in the app, for example after a night without it. */
const NOTIFY_WITHIN = 60 * 60_000;
/** What the system is told in advance. Android allows 500 alarms per app. */
const PLAN_AHEAD = 366 * 86_400_000;
const PLAN_MOST = 200;
const WEEK = 7 * 86_400_000;

interface Options {
  readonly log: ReminderLog;
  readonly events: readonly PersonalEvent[];
  /** False until the events are loaded; checking earlier would lose reminders. */
  readonly ready: boolean;
  readonly zone: string;
  readonly titled: (occurrence: PersonalOccurrence) => string;
  readonly describe: (occurrence: PersonalOccurrence) => string;
  /** What the system calls this kind of notification in its settings. */
  readonly channel: string;
  /** On the notifications of tasks. */
  readonly buttons: { readonly done: string; readonly later: string };
}

export interface Reminders {
  readonly open: readonly PersonalOccurrence[];
  dismiss(eventIds: readonly string[]): Promise<void>;
}

/**
 * Reminds while the app is open. A web app without a server cannot do more; where the system can take
 * over, it gets the coming reminders in advance.
 */
export function useReminders(options: Options): Reminders {
  const { log, events, ready, zone, titled, describe, channel, buttons } = options;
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
        event &&
        occurrencesBetween(engine, [event], day, day, zone).find((o) =>
          isRemindedOf(o, { step, day }),
        )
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
          await platform.notifier.show(titled(occurrence), {
            body: describe(occurrence),
            icon: ICON,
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
  }, [log, events, ready, zone, find, describe, titled]);

  const state = useNotificationState();
  /** What the system should have shown, but did not. */
  const [missed, setMissed] = useState<readonly PlannedReminder[]>([]);
  useEffect(() => {
    if (!ready || !platform.notifier.plan || state !== 'granted') return;
    const plan = () => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      const recent = remindersBetween(engine, events, now - WEEK, now, zone);
      const coming = remindersBetween(engine, events, now, now + PLAN_AHEAD, zone);
      const reminders = [...recent, ...coming.slice(0, PLAN_MOST)].map(({ occurrence, at }) => ({
        eventId: occurrence.event.id,
        title: titled(occurrence),
        body: describe(occurrence),
        at,
        day: occurrence.firstDay,
        ...(isTaskEvent(occurrence.event)
          ? { taskDay: dayToIso(engine, occurrence.eventDay) }
          : {}),
      }));
      platform.notifier.plan?.(reminders, channel, buttons).then(setMissed, () => undefined);
    };
    plan();
    // Coming back is the time to plan further ahead, and for the time zone the user is in now.
    document.addEventListener('visibilitychange', plan);
    return () => document.removeEventListener('visibilitychange', plan);
  }, [events, ready, zone, titled, describe, channel, buttons, state]);

  const shownBySystem = platform.notifier.plan !== undefined && state === 'granted';
  const open = useMemo(
    () =>
      stored
        .filter(
          ({ eventId, at }) =>
            !shownBySystem || missed.some((r) => r.eventId === eventId && r.at === at),
        )
        .sort((a, b) => a.at - b.at)
        // Deleted and moved events need no reminder any more.
        .flatMap((reminder) => find(reminder) ?? []),
    [stored, find, shownBySystem, missed],
  );
  const dismiss = useCallback(
    async (ids: readonly string[]) => {
      platform.notifier.forget?.(ids).catch(() => undefined);
      await log.dismiss(ids).catch(() => undefined);
    },
    [log],
  );
  return { open, dismiss };
}
