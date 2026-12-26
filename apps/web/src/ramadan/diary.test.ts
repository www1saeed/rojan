import { applyChange, invertChange, type PersonalData } from '@rojan/event-engine';
import { expect, it } from 'vitest';
import {
  nextState,
  openDays,
  stateAt,
  undated,
  withOneLess,
  withState,
  withTotal,
  type FastState,
} from './diary';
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

it('corrects how many days are to be made up, and can undo it', () => {
  const total = (data: PersonalData) => openDays(data).length + undated(data);
  const diary = mark(mark(empty, first, 'missed'), first + 1, 'missed');
  const more = applyChange(diary, withTotal(diary, 7, at('21')));
  expect([undated(more), total(more)]).toEqual([5, 7]);
  const fewer = withTotal(more, 1, at('22'));
  const after = applyChange(more, fewer);
  expect([undated(after), openDays(after)]).toEqual([0, [first + 1]]);
  expect(total(applyChange(after, invertChange(more, fewer)))).toBe(7);

  let data = more;
  for (let left = 6; left >= 0; left -= 1) {
    data = applyChange(data, withOneLess(data, at('23')));
    expect(total(data)).toBe(left);
  }
  expect(data.fasts).toHaveLength(2);
});
