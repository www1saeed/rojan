import { civilDateAt, type DayNumber } from '@rojan/calendar-core';
import type { Locale } from '@rojan/localization';
import { useSyncExternalStore } from 'react';
import { engine } from './calendar';
import {
  PATHS,
  asksFor,
  isOutdated,
  placeOf,
  to,
  type Place,
  type Target,
  type View,
} from './pages/addresses';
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

/** The first address, and the only one where pages are written before there is a browser. */
let written: Place = { view: 'month', subpage: '', locale: undefined };
/** For the program that writes the pages of the website. */
export const writePage = (place: Place) => {
  written = place;
};

const MOVED = 'rojan:moved';
const subscribePlace = (callback: () => void) =>
  listen(window, ['hashchange', 'popstate', MOVED], callback);
const here = (): Place => placeOf(window.location.pathname, window.location.hash);

/** The view is part of the address, so that the back button and bookmarks work. */
export const useView = (): View =>
  useSyncExternalStore(
    subscribePlace,
    () => here().view,
    () => written.view,
  );
/** The part after the view: "moon" in science/moon. */
export const useSubpage = (): string =>
  useSyncExternalStore(
    subscribePlace,
    () => here().subpage,
    () => written.subpage,
  );
/** What a link to an event holds: behind the "#" of its page, or in the app behind the view. */
export const useSharedData = (): string =>
  useSyncExternalStore(subscribePlace, () => here().subpage || window.location.hash.slice(1));
/** The language of a page whose address names one. */
export const useAddressLocale = (): Locale | undefined =>
  useSyncExternalStore(subscribePlace, () => asksFor(here()));

/** Shows another view without loading the website again. */
export function go(address: string, replace = false): void {
  if (new URL(address, window.location.href).href !== window.location.href) {
    window.history[replace ? 'replaceState' : 'pushState'](null, '', address);
  }
  window.dispatchEvent(new Event(MOVED));
}

/** Runs once, before the first render: old addresses get their new form, and links stay in the app. */
export function startRouting(locale: () => Locale): void {
  const renew = () => {
    const { pathname, hash } = window.location;
    if (isOutdated(pathname, hash)) go(to(hash.slice(1) as Target, locale()), true);
  };
  renew();
  window.addEventListener('hashchange', renew);
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest?.<HTMLAnchorElement>('a[href]');
    if (!link || link.target || link.hasAttribute('download')) return;
    const { origin, pathname } = new URL(link.href);
    // Other files and websites are opened as usual.
    if (origin !== window.location.origin || !PATHS.has(pathname)) return;
    event.preventDefault();
    go(link.href);
  });
}
