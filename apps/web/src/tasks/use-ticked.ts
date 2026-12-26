import { platform } from '@platform';
import type { PersonalChange, PersonalData } from '@rojan/event-engine';
import { useEffect, useRef } from 'react';
import { changeOf } from './ticked';

/** Stores what was ticked off in the widget or in a notification, as soon as somebody sees the app. */
export function useTicked(options: {
  /** False while a form is open that would write the old state of a task over the new one. */
  ready: boolean;
  data: PersonalData;
  zone: string;
  store: (change: PersonalChange, titles: readonly string[]) => Promise<boolean>;
}) {
  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });
  const { ready } = options;
  useEffect(() => {
    const { ticked } = platform;
    if (!ready || !ticked) return;
    let running = Promise.resolve();
    const run = async () => {
      // Until then, the widget still shows it as ticked off, and it can be undone there.
      if (document.visibilityState === 'hidden') return;
      const list = await ticked.list();
      if (list.length === 0) return;
      const { data, zone, store } = latest.current;
      const found = changeOf(list, data, zone);
      if (!found || (await store(found.change, found.titles))) await ticked.forget(list);
    };
    const start = () => {
      running = running.then(run).catch(() => undefined);
    };
    start();
    const stop = ticked.subscribe(start);
    document.addEventListener('visibilitychange', start);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', start);
    };
  }, [ready]);
}
