import { civilDateAt, type DayNumber } from '@rojan/calendar-core';
import { useSyncExternalStore } from 'react';
import { engine } from './calendar';
import { viewerZone, type Settings } from './settings';

const listen = (target: EventTarget, types: string[], callback: () => void) => {
  for (const type of types) target.addEventListener(type, callback);
  return () => {
    for (const type of types) target.removeEventListener(type, callback);
  };
};

const subscribeOnline = (callback: () => void) => listen(window, ['online', 'offline'], callback);
export const useOnline = (): boolean =>
  useSyncExternalStore(subscribeOnline, () => navigator.onLine);

const subscribeClock = (callback: () => void) => {
  const timer = setInterval(callback, 30_000);
  const stop = listen(document, ['visibilitychange'], callback);
  return () => {
    clearInterval(timer);
    stop();
  };
};
/** Today in the chosen time zone; changes at midnight while the app is open. */
export const useToday = (timeZone: Settings['timeZone']): DayNumber =>
  useSyncExternalStore(subscribeClock, () =>
    engine.toDayNumber(civilDateAt(new Date(), timeZone === 'system' ? undefined : timeZone)),
  );

/** The start of the current minute, in milliseconds since 1970. */
export const useMinute = (): number =>
  useSyncExternalStore(subscribeClock, () => Math.floor(Date.now() / 60_000) * 60_000);

/** The chosen time zone, or the one of the device; that can change while the app is open. */
export const useZone = (settings: Settings): string =>
  useSyncExternalStore(subscribeClock, () => viewerZone(settings));

export const VIEWS = [
  'month',
  'week',
  'day',
  'agenda',
  'occasions',
  'converter',
  'settings',
  'about',
  'science',
  'history',
] as const;
export type View = (typeof VIEWS)[number];

const subscribeHash = (callback: () => void) => listen(window, ['hashchange'], callback);
/** The view is part of the URL, so that the back button and bookmarks work. */
export const useView = (): View =>
  useSyncExternalStore(
    subscribeHash,
    () => VIEWS.find((view) => window.location.hash.split('/')[0] === `#${view}`) ?? 'month',
  );

/** The part after the view: "moon" in #science/moon. */
export const useSubpage = (): string =>
  useSyncExternalStore(subscribeHash, () => window.location.hash.split('/')[1] ?? '');
