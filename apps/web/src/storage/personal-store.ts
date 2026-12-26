import {
  applyChange,
  invertChange,
  withDeletions,
  type PersonalChange,
  type PersonalData,
  type PersonalDataRepository,
} from '@rojan/event-engine';

export interface PersonalState {
  readonly status: 'loading' | 'ready' | 'failed';
  readonly data: PersonalData;
  readonly unreadable: number;
}

export interface PersonalStore {
  getState(): PersonalState;
  subscribe(listener: () => void): () => void;
  /**
   * Stores a change and returns the change that undoes it. If storing fails, the promise rejects and
   * the shown data stays as it is on disk.
   */
  apply(change: PersonalChange): Promise<PersonalChange>;
}

/** Keeps all personal data in memory, for synchronous rendering, in step with the repository. */
export function createPersonalStore(repository: PersonalDataRepository): PersonalStore {
  let state: PersonalState = {
    status: 'loading',
    data: { events: [], categories: [] },
    unreadable: 0,
  };
  const listeners = new Set<() => void>();
  const set = (next: PersonalState): void => {
    state = next;
    for (const listener of listeners) listener();
  };

  // One after the other, so that a slow reload cannot overwrite a newer change.
  let queue: Promise<unknown> = Promise.resolve();
  const enqueue = <T>(task: () => Promise<T>): Promise<T> => {
    const result = queue.then(task);
    queue = result.catch(() => undefined);
    return result;
  };
  const reload = () =>
    enqueue(async () => {
      try {
        set({ status: 'ready', ...(await repository.load()) });
      } catch {
        set({ ...state, status: 'failed' });
      }
    });

  repository.subscribe(() => void reload());
  void reload();

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    apply: (change) =>
      enqueue(async () => {
        const complete = withDeletions(state.data, change, new Date().toISOString());
        const undo = invertChange(state.data, complete);
        await repository.apply(complete);
        set({ ...state, data: applyChange(state.data, complete) });
        return undo;
      }),
  };
}
