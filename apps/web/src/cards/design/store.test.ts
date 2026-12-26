import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../storage/database';
import type { DesignPart } from './model';
import { WHOLE } from './photos';
import { createCardStore, type SavedCard } from './store';

const photo = (id: string): DesignPart => ({
  id,
  kind: 'photo',
  photo: id,
  crop: WHOLE,
  frame: 'circle',
  size: 300,
  x: 0,
  y: 0,
  angle: 0,
});
const card = (id: string, changed: number, parts: readonly DesignPart[] = []): SavedCard => ({
  id,
  changed,
  occasion: 'birthday',
  format: 'card',
  design: { motif: 'roses', palette: 0, ground: 'motif', parts },
  thumbnail: 'data:,',
});
const bytes = (...ids: string[]) =>
  new Map(ids.map((id) => [id, { type: 'image/png', bytes: new Uint8Array([1, 2]).buffer }]));

let name: string;
let count = 0;
beforeEach(() => void (name = `cards-${(count += 1)}`));
const photosIn = async () =>
  (await openDatabase(name, [() => undefined])).getAllKeys('photos').then((keys) => keys.sort());

describe('stored cards', () => {
  it('come back, the last one first', async () => {
    const store = createCardStore(name);
    await store.save(card('a', 1));
    await store.save(card('b', 2));
    expect((await store.list()).map(({ id }) => id)).toEqual(['b', 'a']);
    await store.save(card('a', 3));
    expect((await store.list()).map(({ id }) => id)).toEqual(['a', 'b']);
  });

  it('share their photos, which go with the last card', async () => {
    const store = createCardStore(name);
    await store.save(card('a', 1, [photo('p'), photo('q')]), bytes('p', 'q'));
    await store.save(card('b', 2, [photo('p')]));
    await store.remove('a');
    expect(await photosIn()).toEqual(['p']);
    const deleted = await store.remove('b');
    expect(await photosIn()).toEqual([]);
    // Undoing brings back the photo, too.
    await store.save(deleted!.card, deleted!.photos);
    expect(await photosIn()).toEqual(['p']);
    expect(await store.list()).toHaveLength(1);
  });

  it('are left out, but kept, when a newer version has made them', async () => {
    const store = createCardStore(name);
    const newer = { ...card('a', 1), occasion: 'landing on Mars' } as unknown as SavedCard;
    await store.save(newer);
    expect(await store.list()).toEqual([]);
    expect(await store.remove('a')).toMatchObject({ card: { id: 'a' } });
    expect(await store.remove('a')).toBeUndefined();
  });
});
