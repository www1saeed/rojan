import { useSyncExternalStore } from 'react';

const subscribe = (callback: () => void) => {
  const timer = setInterval(callback, 1000);
  return () => clearInterval(timer);
};
/** For the pages that are written in advance. */
const written = Date.now();

/** The current time in milliseconds, renewed every second. */
export const useNow = (): number =>
  useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / 1000) * 1000,
    () => written,
  );
/** A page that is written in advance cannot count. */
export const COUNTS = typeof window !== 'undefined';
