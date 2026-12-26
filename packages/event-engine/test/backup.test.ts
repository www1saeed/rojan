import { describe, expect, it } from 'vitest';
import {
  applyChange,
  readBackup,
  restoreChange,
  writeBackup,
  type Category,
  type PersonalData,
} from '../src/index';
import { engine, event, series } from './helpers';

const family: Category = { id: 'f', name: 'خانواده', color: 'green' };
const old = { ...event('2026-12-24'), id: 'a' };
const newer = { ...old, title: 'Newer', updatedAt: '2026-12-25T00:00:00.000Z' };
const data: PersonalData = {
  events: [
    old,
    { ...series('solar-hijri', [1403, 12, 30], 'yearly', { removed: [1] }), id: 'b' },
    {
      ...event('2026-12-24'),
      id: 'c',
      description: 'Line 1\n"Line 2"',
      categoryId: 'f',
      time: { start: '10:00', end: '11:00', zone: 'Asia/Tehran' },
    },
  ],
  categories: [family],
};
const backup = { createdAt: '2026-12-24T12:00:00.000Z', data, settings: { locale: 'fa' } };
const file = JSON.parse(writeBackup(backup)) as Record<string, unknown>;

describe('backup file', () => {
  it('restores exactly what was written', () => {
    expect(readBackup(engine, writeBackup(backup))).toEqual({ backup });
  });

  it('raises the version only for what older apps do not know', () => {
    const version = (data: PersonalData) =>
      (JSON.parse(writeBackup({ ...backup, data })) as { schemaVersion: number }).schemaVersion;
    expect(version(data)).toBe(2);
    const birthday = {
      ...series('solar-hijri', [1370, 5, 1], 'yearly'),
      person: { kind: 'birthday', yearKnown: true, group: 'family' },
    } as const;
    expect(version({ ...data, events: [birthday] })).toBe(3);
    const position = { nth: 4, weekday: 4 } as const;
    const fourth = series('gregorian', [2026, 12, 24], 'monthly', { position });
    expect(version({ ...data, events: [birthday, fourth] })).toBe(5);
    const text = writeBackup({ ...backup, data: { ...data, events: [birthday] } });
    expect(readBackup(engine, text)).toMatchObject({ backup: { data: { events: [birthday] } } });
  });

  it('contains what was deleted', () => {
    const deletions = [{ id: 'gone', deletedAt: '2026-12-26T00:00:00.000Z' }];
    const text = writeBackup({ ...backup, data: { ...data, deletions } });
    expect(readBackup(engine, text)).toEqual({
      backup: { ...backup, data: { ...data, deletions } },
    });
    const broken = text.replace('"2026-12-26T00:00:00.000Z"\n    }', '"soon"\n    }');
    expect(broken).not.toBe(text);
    expect(readBackup(engine, broken)).toEqual({ problem: 'invalid-entry' });
  });

  it('reads backups of version 0.2', () => {
    const old = JSON.stringify({ ...file, schemaVersion: 1 });
    expect(readBackup(engine, old)).toEqual({ backup });
  });

  it.each([
    ['text', 'hello', 'not-a-backup'],
    ['cut off', writeBackup(backup).slice(0, -20), 'not-a-backup'],
    ['null', 'null', 'not-a-backup'],
    ['other JSON', '{"events":[]}', 'not-a-backup'],
    ['no events', JSON.stringify({ ...file, events: undefined }), 'not-a-backup'],
    ['newer', JSON.stringify({ ...file, schemaVersion: 9 }), 'newer-version'],
    ['one bad event', JSON.stringify({ ...file, events: [old, { id: 'x' }] }), 'invalid-entry'],
    ['duplicate', JSON.stringify({ ...file, events: [old, old] }), 'invalid-entry'],
    ['bad category', JSON.stringify({ ...file, categories: [{ id: 'x' }] }), 'invalid-entry'],
  ])('rejects: %s', (_, text, problem) => {
    expect(readBackup(engine, text)).toEqual({ problem });
  });
});

describe('restore', () => {
  const extra = { ...event('2027-01-01'), id: 'z' };
  const current: PersonalData = {
    events: [newer, extra],
    categories: [{ ...family, name: 'Home' }],
  };
  const byId = ({ events }: PersonalData) =>
    Object.fromEntries(events.map(({ id, title }) => [id, title]));

  it('merges without deleting or going back to older versions', () => {
    const result = applyChange(current, restoreChange(current, data, 'merge'));
    expect(byId(result)).toEqual({ a: 'Newer', b: 'Test', c: 'Test', z: 'Test' });
    expect(result.categories[0]?.name).toBe('Home');
  });

  it('replaces everything', () => {
    const result = applyChange(current, restoreChange(current, data, 'replace'));
    expect(byId(result)).toEqual({ a: 'Test', b: 'Test', c: 'Test' });
    expect(result.categories).toEqual([family]);
  });

  it('changes nothing if the data is the same', () => {
    expect(restoreChange(data, data, 'replace')).toEqual({
      events: { put: [], remove: [] },
      categories: { put: [], remove: [] },
      tasks: { put: [], remove: [] },
      lists: { put: [], remove: [] },
      phrases: { put: [], remove: [] },
      templates: { put: [], remove: [] },
      fasts: { put: [], remove: [] },
    });
  });
});
