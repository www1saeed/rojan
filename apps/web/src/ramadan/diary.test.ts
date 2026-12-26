import { applyChange, type PersonalData } from '@rojan/event-engine';
import { expect, it } from 'vitest';
import { nextState, openDays, stateAt, withState, type FastState } from './diary';
import { ramadanOf } from './model';

const { first, length } = ramadanOf(1448);
const at = (now: string) => ({ now: `2027-03-${now}T08:00:00.000Z`, today: first + 60 });
const empty: PersonalData = { events: [], categories: [] };
const mark = (data: PersonalData, day: number, state: FastState, now = '20') =>
  applyChange(data, withState(data, [day], state, at(now)));

it('goes through all states of a day', () => {
  let state: FastState = 'none';
  let data = empty;
  const seen: FastState[] = [];
  for (let step = 0; step < 4; step += 1) {
    state = nextState(state);
    data = mark(data, first, state);
    seen.push(stateAt(data, first));
  }
  expect(seen).toEqual(['fasted', 'missed', 'madeUp', 'none']);
  expect(data.fasts).toBeUndefined();
});

it('keeps one entry for a day and when it was made', () => {
  const data = mark(mark(empty, first, 'fasted', '20'), first, 'missed', '21');
  expect(data.fasts).toHaveLength(1);
  expect(data.fasts![0]).toMatchObject({
    createdAt: '2027-03-20T08:00:00.000Z',
    updatedAt: '2027-03-21T08:00:00.000Z',
  });
});

it('lists what is to be made up, across the years', () => {
  let data = mark(mark(empty, first + 4, 'missed'), first + 2, 'missed');
  data = mark(data, first + 1, 'fasted');
  data = mark(data, first + 3, 'madeUp');
  data = mark(data, ramadanOf(1447).first, 'missed');
  // Not in Ramadan by the calendar, for example after a correction
  data = mark(data, first + length, 'missed');
  expect(openDays(data)).toEqual([ramadanOf(1447).first, first + 2, first + 4]);
});
