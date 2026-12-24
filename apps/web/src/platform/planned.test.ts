import { describe, expect, it } from 'vitest';
import { planDifference, plannedId } from './planned';

const reminder = (title: string, at = 1000) => ({ title, body: '10:00', at, day: 5 });

describe('planned reminders', () => {
  it('have an ID that Android accepts and that follows their content', () => {
    const ids = Array.from({ length: 5000 }, (_, i) => plannedId(reminder('تولد 🎂', i * 60_000)));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => Number.isInteger(id) && id >= 0 && id <= 0x7fffffff)).toBe(true);
    expect(plannedId(reminder('a'))).toBe(plannedId(reminder('a')));
    expect(plannedId(reminder('a'))).not.toBe(plannedId(reminder('b')));
  });

  it('change only where something changed', () => {
    const [same, old, next] = [reminder('same'), reminder('old'), reminder('new')];
    const { cancel, add } = planDifference([plannedId(same), plannedId(old)], [same, next]);
    expect(cancel).toEqual([plannedId(old)]);
    expect([...add.values()]).toEqual([next]);
  });
});
