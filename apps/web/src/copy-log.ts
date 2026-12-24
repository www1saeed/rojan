import type { Written } from '@rojan/ical';

const KEY = 'rojan.device-copies';

/**
 * What the last copy has written for occurrences without a common rule. Only so can Rojan tell what
 * the user has moved or deleted in the other calendar. If the log is lost, they are written again.
 */
export function createCopyLog(storage: () => Pick<Storage, 'getItem' | 'setItem'>) {
  const all = (): Record<string, Written> => {
    try {
      const stored: unknown = JSON.parse(storage().getItem(KEY) ?? '{}');
      return typeof stored === 'object' && stored !== null
        ? (stored as Record<string, Written>)
        : {};
    } catch {
      return {};
    }
  };
  return {
    read: (link: string): Written => all()[link] ?? {},
    save(link: string, written: Written) {
      const { [link]: _, ...others } = all();
      const next = Object.keys(written).length > 0 ? { ...others, [link]: written } : others;
      try {
        storage().setItem(KEY, JSON.stringify(next));
      } catch {
        // Without space, moved occurrences are written again.
      }
    },
  };
}

/** Runs one task after the other, also after one has failed. */
export function createQueue() {
  let last: Promise<unknown> = Promise.resolve();
  return <T>(task: () => Promise<T>): Promise<T> => {
    const result = last.then(task);
    last = result.catch(() => undefined);
    return result;
  };
}
