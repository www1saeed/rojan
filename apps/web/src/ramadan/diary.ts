import type { DayNumber } from '@rojan/calendar-core';
import {
  dayToIso,
  fastId,
  isoToDay,
  type Fast,
  type PersonalChange,
  type PersonalData,
} from '@rojan/event-engine';
import { engine } from '../calendar';
import { isRamadan } from './model';

export const FAST_STATES = ['none', 'fasted', 'missed', 'madeUp'] as const;
export type FastState = (typeof FAST_STATES)[number];

export const stateOf = (fast: Fast | undefined): FastState =>
  !fast ? 'none' : fast.madeUp ? 'madeUp' : fast.state;

export const nextState = (state: FastState): FastState =>
  FAST_STATES[(FAST_STATES.indexOf(state) + 1) % FAST_STATES.length]!;

const find = ({ fasts = [] }: PersonalData, day: DayNumber): Fast | undefined => {
  const id = fastId(dayToIso(engine, day));
  return fasts.find((fast) => fast.id === id);
};

export const stateAt = (data: PersonalData, day: DayNumber): FastState => stateOf(find(data, day));

export interface Moment {
  /** UTC timestamp. */
  readonly now: string;
  readonly today: DayNumber;
}

export function withState(
  data: PersonalData,
  days: readonly DayNumber[],
  state: FastState,
  { now, today }: Moment,
): PersonalChange {
  const ids = days.map((day) => fastId(dayToIso(engine, day)));
  if (state === 'none') return { fasts: { remove: ids } };
  const put = days.map((day, index): Fast => {
    const date = dayToIso(engine, day);
    return {
      id: ids[index]!,
      date,
      state: state === 'fasted' ? 'fasted' : 'missed',
      ...(state === 'madeUp' ? { madeUp: dayToIso(engine, today) } : {}),
      createdAt: find(data, day)?.createdAt ?? now,
      updatedAt: now,
    };
  });
  return { fasts: { put } };
}

/**
 * Days that are still to be made up, the oldest first. If the calendar is corrected, a day can turn
 * out to lie outside of Ramadan; then nothing was missed.
 */
export const openDays = ({ fasts = [] }: PersonalData): DayNumber[] =>
  fasts
    .filter((fast) => stateOf(fast) === 'missed')
    .map(({ date }) => isoToDay(engine, date))
    .filter(isRamadan)
    .sort((a, b) => a - b);
