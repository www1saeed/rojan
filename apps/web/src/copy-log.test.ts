import { describe, expect, it } from 'vitest';
import { createCopyLog, createQueue } from './copy-log';

describe('log of copies', () => {
  it('keeps what was written until the copy is removed, and survives broken data', () => {
    const map = new Map<string, string>();
    const storage = {
      getItem: (key: string) => map.get(key) ?? null,
      setItem: (key: string, value: string) => void map.set(key, value),
    };
    const log = createCopyLog(() => storage);
    log.save('a', { 0: 1, 1: 2 });
    log.save('b', { 0: 3 });
    expect(log.read('a')).toEqual({ 0: 1, 1: 2 });
    log.save('a', {});
    expect(log.read('a')).toEqual({});
    expect(log.read('b')).toEqual({ 0: 3 });
    for (const key of map.keys()) map.set(key, '[broken');
    expect(log.read('b')).toEqual({});
  });
});

it('runs one task after the other, also after a failure', async () => {
  const queue = createQueue();
  const steps: string[] = [];
  const task = (name: string, fails = false) =>
    queue(async () => {
      steps.push(`${name} starts`);
      await Promise.resolve();
      steps.push(`${name} ends`);
      if (fails) throw new Error(name);
    });
  await Promise.allSettled([task('a', true), task('b')]);
  expect(steps).toEqual(['a starts', 'a ends', 'b starts', 'b ends']);
});
