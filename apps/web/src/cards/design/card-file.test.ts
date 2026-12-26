import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { readCards, writeCards } from './card-file';
import { WHOLE } from './photos';
import { createCardStore, type SavedCard } from './store';

const card = (id: string, changed = 1, change: object = {}): SavedCard => ({
  id,
  changed,
  occasion: 'birthday',
  format: 'card',
  thumbnail: 'data:image/webp;base64,AAAA',
  design: {
    motif: 'roses',
    palette: 0,
    ground: 'photo',
    photo: { id: 'p', crop: WHOLE, veil: 0.4 },
    parts: [
      {
        id: 't',
        kind: 'text',
        role: 'name',
        text: 'سارا',
        font: 'classic',
        size: 90,
        width: 800,
        align: 'center',
        color: '#ff0000',
        shadow: true,
        x: 540,
        y: 300,
        angle: 0.2,
      },
      {
        id: 's',
        kind: 'sticker',
        sticker: 'rose',
        size: 200,
        mirrored: false,
        x: 1,
        y: 2,
        angle: 0,
      },
    ],
    ...change,
  },
});
// More than fits into one call of a function
const bytes = Uint8Array.from({ length: 100_000 }, (_, i) => i % 256).buffer;
const photos = new Map([['p', { type: 'image/webp', bytes }]]);
const read = (cards: readonly unknown[], change: object = {}) =>
  readCards(JSON.stringify({ format: 'rojan-cards', version: 1, cards, photos: {}, ...change }));

describe('a file with cards', () => {
  it('brings back everything', () => {
    const cards = [card('a'), card('b')];
    const found = readCards(writeCards({ cards, photos }, '2026-12-26T00:00:00Z'));
    if ('problem' in found) throw new Error(found.problem);
    expect(found.cards).toEqual(cards);
    expect(found.skipped).toBe(0);
    expect(new Uint8Array(found.photos.get('p')!.bytes)).toEqual(new Uint8Array(bytes));
  });

  it('is refused if it is something else', () => {
    for (const text of ['', 'null', '[]', '{"format":"rojan-backup","version":1}']) {
      expect(readCards(text)).toEqual({ problem: 'not-cards' });
    }
    expect(read([], { version: 2 })).toEqual({ problem: 'newer-version' });
  });

  it('leaves out cards that are broken or dangerous', () => {
    const broken = [
      null,
      { ...card('a'), id: '../a' },
      { ...card('a'), thumbnail: 'https://example.com/a.png' },
      { ...card('a'), thumbnail: 'data:image/svg+xml;base64,AAAA' },
      { ...card('a'), occasion: 'unknown' },
      card('a', 1, { motif: 'constructor' }),
      card('a', 1, { palette: 7 }),
      card('a', 1, { ground: 'url(x)' }),
      card('a', 1, { parts: [{ ...card('a').design.parts[0], x: '1' }] }),
      card('a', 1, { parts: [{ ...card('a').design.parts[1], sticker: 'toString' }] }),
      card('a', 1, { parts: {} }),
    ];
    expect(read([...broken, card('good')])).toMatchObject({
      cards: [{ id: 'good' }],
      skipped: broken.length,
    });
    expect(read([card('a')], { photos: { p: { type: 'text/html', data: 'AAAA' } } })).toMatchObject(
      { cards: [{ id: 'a' }], photos: new Map() },
    );
  });

  it('never replaces a card that is newer here', async () => {
    const store = createCardStore('card-file');
    await store.save(card('a', 5), photos);
    await store.save(card('b', 5));
    const count = await store.add([card('a', 4), card('b', 6), card('c')], photos);
    expect(count).toEqual({ added: 1, updated: 1, same: 1 });
    const all = await store.all();
    expect(all.cards.map(({ id, changed }) => `${id}${changed}`)).toEqual(['a5', 'b6', 'c1']);
    expect([...all.photos.keys()]).toEqual(['p']);
  });
});
