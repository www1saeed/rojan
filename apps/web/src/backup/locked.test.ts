import { createCalendarEngine } from '@rojan/calendar-core';
import { readBackup, writeBackup } from '@rojan/event-engine';
import { describe, expect, it } from 'vitest';
import { lockBackup, readLocked, unlockBackup } from './locked';

const text = writeBackup({
  createdAt: '2026-12-26T00:00:00.000Z',
  data: { events: [], categories: [{ id: 'c', name: 'خانواده', color: 'green' }] },
});

describe('a backup with a password', () => {
  it('opens with the password only', async () => {
    const file = await lockBackup(text, 'گل سرخ 1405');
    expect(file).not.toContain('خانواده');
    const locked = readLocked(file)!;
    expect(await unlockBackup(locked, 'گل سرخ 1405')).toBe(text);
    expect(await unlockBackup(locked, 'گل سرخ 1406')).toBeUndefined();
    // Another time, everything is different.
    expect(readLocked(await lockBackup(text, 'گل سرخ 1405'))!.data).not.toEqual(locked.data);
  });

  it('does not depend on how a letter was typed', async () => {
    const locked = readLocked(await lockBackup(text, 'Caf\u00e9 am Meer'))!;
    expect(await unlockBackup(locked, 'Cafe\u0301 am Meer')).toBe(text);
  });

  it('does not open after a change', async () => {
    const locked = readLocked(await lockBackup(text, 'password'))!;
    const data = locked.data.slice();
    data[3] = data[3]! ^ 1;
    expect(await unlockBackup({ ...locked, data }, 'password')).toBeUndefined();
  });

  it('is not mistaken for another file', async () => {
    const file = await lockBackup(text, 'password');
    expect(readLocked(text)).toBeUndefined();
    expect(readLocked('{')).toBeUndefined();
    expect(readLocked('null')).toBeUndefined();
    expect(readLocked(file.replace('600000', '6000000000'))).toBeUndefined();
    expect(readLocked(file.replace(/"iv": "[^"]*"/, '"iv": "%"'))).toBeUndefined();
    // Without the password, it is no backup for the rest of the app.
    expect(readBackup(createCalendarEngine(), file)).toEqual({ problem: 'not-a-backup' });
  });
});
