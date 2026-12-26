import {
  applyChange,
  fromInstant,
  isoToDay,
  type PersonalChange,
  type PersonalData,
  type Task,
} from '@rojan/event-engine';
import { engine } from '../calendar';
import { dayOf, withDone } from './model';

/** Something that was ticked off outside of the app. */
export interface Ticked {
  /** ID of the task. */
  readonly id: string;
  /** The day it was due on, in its own time zone. */
  readonly day: string;
  /** Milliseconds since 1970. */
  readonly at: number;
}

/** Ticks the tasks off as if the app had been open. What is done or gone already is left out. */
export function changeOf(ticked: readonly Ticked[], data: PersonalData, zone: string) {
  const put = new Map<string, Task>();
  const remove = new Set<string>();
  const titles = new Set<string>();
  let next = data;
  for (const { id, day: iso, at } of [...ticked].sort((a, b) => a.at - b.at)) {
    const task = next.tasks?.find((item) => item.id === id);
    const day = isoToDay(engine, iso);
    const start = task && dayOf(task);
    if (!task || task.doneAt || start === undefined || start > day) continue;
    const moment = { now: new Date(at).toISOString(), today: fromInstant(at, zone).day, day };
    const change = withDone(task, true, next, moment);
    next = applyChange(next, change);
    for (const item of change.tasks?.put ?? []) {
      put.set(item.id, item);
      remove.delete(item.id);
    }
    for (const gone of change.tasks?.remove ?? []) {
      put.delete(gone);
      remove.add(gone);
    }
    titles.add(task.title);
  }
  if (put.size === 0) return undefined;
  const tasks: PersonalChange['tasks'] = { put: [...put.values()], remove: [...remove] };
  return { change: { tasks }, titles: [...titles] };
}
