import { useSyncExternalStore } from 'react';
import { nowruzAt, nowruzOf } from './model';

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
const stateAt = (now: number) => {
  const { year, begun } = nowruzAt(now);
  return begun ? -year : year;
};
/** The festival that is on, or else the next one. Changes only when one begins or ends. */
export function useNowruz() {
  const state = useSyncExternalStore(
    subscribe,
    () => stateAt(Date.now()),
    () => stateAt(written),
  );
  return { nowruz: nowruzOf(Math.abs(state)), begun: state < 0 };
}
/** A page that is written in advance cannot count. */
export const COUNTS = typeof window !== 'undefined';
