/** What can be undone, and done again. */
export interface History<T> {
  readonly past: readonly T[];
  readonly now: T;
  readonly future: readonly T[];
  /** Changes with the same tag that follow each other are one step, such as a movement. */
  readonly tag?: string | undefined;
}
export type Step<T> =
  | { readonly type: 'change'; readonly to: (now: T) => T; readonly tag?: string }
  /** The next change is a step of its own, whatever its tag. */
  | { readonly type: 'rest' }
  | { readonly type: 'undo' }
  | { readonly type: 'redo' };

const MOST = 100;

export function follow<T>(history: History<T>, step: Step<T>): History<T> {
  const { past, now, future } = history;
  switch (step.type) {
    case 'change': {
      const next = step.to(now);
      if (next === now) return history;
      const same = step.tag !== undefined && step.tag === history.tag;
      return {
        past: same ? past : [...past, now].slice(-MOST),
        now: next,
        future: [],
        tag: step.tag,
      };
    }
    case 'rest':
      return history.tag === undefined ? history : { past, now, future };
    case 'undo':
      return past.length === 0
        ? history
        : { past: past.slice(0, -1), now: past.at(-1)!, future: [now, ...future] };
    case 'redo':
      return future.length === 0
        ? history
        : { past: [...past, now], now: future[0]!, future: future.slice(1) };
  }
}
