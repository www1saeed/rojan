import type { DayNumber } from '@rojan/calendar-core';
import { platform } from '@platform';
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { DAY, isSupported, toOccurrence, UNIX_EPOCH_DAY } from './device-occurrence';
import type { DeviceEvent } from './platform/types';

/** Around what is on the screen, so that turning a page needs no waiting. */
const MARGIN = 45;
/** Jumping further than this starts anew instead of loading everything in between. */
const FAR = 400;

// The IDs belong to this device. Therefore they are not part of the settings, which a backup moves
// to other devices.
const KEY = 'rojan.device-calendars';
const NONE: readonly string[] = [];
const listeners = new Set<() => void>();
let chosen: readonly string[] | undefined;
function readChosen(): readonly string[] {
  if (chosen) return chosen;
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    chosen = Array.isArray(stored) ? stored.filter((id) => typeof id === 'string') : NONE;
  } catch {
    chosen = NONE;
  }
  return chosen;
}
export function chooseDeviceCalendars(ids: readonly string[]): void {
  chosen = ids;
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    // The choice holds until the app is closed.
  }
  for (const listener of listeners) listener();
}
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export const useChosenCalendars = (): readonly string[] =>
  useSyncExternalStore(subscribe, () => (platform.deviceCalendars ? readChosen() : NONE));

interface Range {
  readonly first: DayNumber;
  readonly last: DayNumber;
}

/** Events of the chosen calendars in the range that the views have asked for. */
export function useDeviceEvents(viewerZone: string, untitled: string) {
  const calendars = useChosenCalendars();
  const [range, setRange] = useState<Range>();
  const [version, setVersion] = useState(0);
  const [events, setEvents] = useState<readonly DeviceEvent[]>([]);

  const need = useCallback((first: DayNumber, last: DayNumber) => {
    if (!platform.deviceCalendars) return;
    setRange((known) => {
      if (known && known.first <= first && known.last >= last) return known;
      const wanted = { first: first - MARGIN, last: last + MARGIN };
      if (!known || first > known.last + FAR || last < known.first - FAR) return wanted;
      return {
        first: Math.min(known.first, wanted.first),
        last: Math.max(known.last, wanted.last),
      };
    });
  }, []);

  useEffect(() => {
    if (!platform.deviceCalendars) return;
    const reload = () => setVersion((v) => v + 1);
    // The permission may have been granted or withdrawn in the settings of Android.
    const onVisible = () => {
      if (document.visibilityState === 'visible') reload();
    };
    document.addEventListener('visibilitychange', onVisible);
    const stop = platform.deviceCalendars.onChange(reload);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      stop();
    };
  }, []);

  useEffect(() => {
    if (!platform.deviceCalendars || !range) return;
    let current = true;
    const load =
      calendars.length === 0
        ? Promise.resolve([])
        : platform.deviceCalendars.events(
            calendars,
            // A day more on both sides, because the zone of the viewer is not known here.
            (range.first - 1 - UNIX_EPOCH_DAY) * DAY,
            (range.last + 2 - UNIX_EPOCH_DAY) * DAY,
          );
    load
      // The user can take back the permission at any time.
      .catch(() => [])
      .then((found) => {
        if (current) setEvents(found);
      });
    return () => {
      current = false;
    };
  }, [calendars, range, version]);

  const occurrences = useMemo(
    () => events.filter(isSupported).map((event) => toOccurrence(event, viewerZone, untitled)),
    [events, viewerZone, untitled],
  );
  return { occurrences, need };
}
