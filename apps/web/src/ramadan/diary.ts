import type { DayNumber } from '@rojan/calendar-core';
import {
  dayToIso,
  fastId,
  OWED_ID,
  isoToDay,
  type Fast,
  type FastRecord,
  type OwedFasts,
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

const isDay = (record: FastRecord): record is Fast => record.id !== OWED_ID;

const find = ({ fasts = [] }: PersonalData, day: DayNumber): Fast | undefined => {
  const id = fastId(dayToIso(engine, day));
  return fasts.filter(isDay).find((fast) => fast.id === id);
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
    .filter(isDay)
    .filter((fast) => stateOf(fast) === 'missed')
    .map(({ date }) => isoToDay(engine, date))
    .filter(isRamadan)
    .sort((a, b) => a - b);

const owedIn = ({ fasts = [] }: PersonalData) =>
  fasts.find((record): record is OwedFasts => record.id === OWED_ID);

/** Days without a date. */
export const undated = (data: PersonalData): number => owedIn(data)?.count ?? 0;

/** Corrects how many days are to be made up. If the diary has more, its oldest days were made up. */
export function withTotal(data: PersonalData, total: number, moment: Moment): PersonalChange {
  const open = openDays(data);
  const made = open.slice(0, Math.max(0, open.length - total));
  const put = withState(data, made, 'madeUp', moment).fasts?.put ?? [];
  const count = total - open.length;
  const owed = owedIn(data);
  if (count <= 0) return { fasts: { put, ...(owed ? { remove: [OWED_ID] } : {}) } };
  const { now } = moment;
  const next = { id: OWED_ID, count, createdAt: owed?.createdAt ?? now, updatedAt: now } as const;
  return { fasts: { put: [next] } };
}

/** The oldest day of the diary first, then those without a date. */
export function withOneLess(data: PersonalData, moment: Moment): PersonalChange {
  const [oldest] = openDays(data);
  return oldest === undefined
    ? withTotal(data, undated(data) - 1, moment)
    : withState(data, [oldest], 'madeUp', moment);
}
