import type { IDBPDatabase, IDBPTransaction } from 'idb';
import { lazyDatabase } from '../../storage/database';
import { FORMATS, type Format } from '../card';
import { OCCASIONS, type Occasion } from '../motif';
import { MOTIFS } from '../motifs';
import { STICKERS } from '../stickers';
import { FRAMES } from './frames';
import { photosOf, type Design } from './model';
import { photoOf, recallPhoto } from './photos';

/** A card that somebody has designed. */
export interface SavedCard {
  readonly id: string;
  /** Milliseconds since 1970. */
  readonly changed: number;
  readonly occasion: Occasion;
  readonly format: Format;
  readonly design: Design;
  /** A small picture of it, as a data URL. */
  readonly thumbnail: string;
}
/** Bytes instead of a Blob, because not every browser can store a Blob. */
export interface StoredPhoto {
  readonly type: string;
  readonly bytes: ArrayBuffer;
}
export interface DeletedCard {
  readonly card: SavedCard;
  readonly photos: ReadonlyMap<string, StoredPhoto>;
}

/** Never change a published step; append a new one. Cards are apart from the events of the user. */
const UPGRADES = [
  (database: IDBPDatabase) => {
    database.createObjectStore('cards', { keyPath: 'id' });
    database.createObjectStore('photos');
  },
];
export const createCardStore = (name: string) => {
  const open = lazyDatabase(name, UPGRADES);

  return {
    /** The last one first. Cards that a newer version has made stay stored, but are left out. */
    async list(): Promise<readonly SavedCard[]> {
      const cards = (await (await open()).getAll('cards')) as SavedCard[];
      return cards.filter(isKnown).sort((a, b) => b.changed - a.changed);
    },

    async save(card: SavedCard, known?: DeletedCard['photos']): Promise<void> {
      const photos = new Map(known);
      // Before the transaction, which would not wait for them.
      for (const id of photosOf(card.design)) {
        const data = photoOf(id)?.data;
        if (data && !photos.has(id)) {
          photos.set(id, { type: data.type, bytes: await data.arrayBuffer() });
        }
      }
      const change = (await open()).transaction(['cards', 'photos'], 'readwrite');
      await change.objectStore('cards').put(card);
      const store = change.objectStore('photos');
      for (const [id, photo] of photos) {
        if ((await store.getKey(id)) === undefined) await store.put(photo, id);
      }
      await tidy(change);
      await change.done;
    },

    /** All cards that this version knows, with their photos. */
    async all(): Promise<{ cards: readonly SavedCard[]; photos: Map<string, StoredPhoto> }> {
      const read = (await open()).transaction(['cards', 'photos']);
      const cards = ((await read.objectStore('cards').getAll()) as SavedCard[]).filter(isKnown);
      const photos = new Map<string, StoredPhoto>();
      for (const id of new Set(cards.flatMap(({ design }) => photosOf(design)))) {
        const stored = (await read.objectStore('photos').get(id)) as StoredPhoto | undefined;
        if (stored) photos.set(id, stored);
      }
      return { cards, photos };
    },

    /** Adds cards of another device, all or none. Of the same card, the newer one stays. */
    async add(cards: readonly SavedCard[], photos: ReadonlyMap<string, StoredPhoto>) {
      const change = (await open()).transaction(['cards', 'photos'], 'readwrite');
      const count = { added: 0, updated: 0, same: 0 };
      for (const card of cards) {
        const known = (await change.objectStore('cards').get(card.id)) as SavedCard | undefined;
        if (known && known.changed >= card.changed) {
          count.same += 1;
          continue;
        }
        count[known ? 'updated' : 'added'] += 1;
        await change.objectStore('cards').put(card);
      }
      const store = change.objectStore('photos');
      for (const [id, photo] of photos) {
        if ((await store.getKey(id)) === undefined) await store.put(photo, id);
      }
      await tidy(change);
      await change.done;
      return count;
    },

    async remove(id: string): Promise<DeletedCard | undefined> {
      const change = (await open()).transaction(['cards', 'photos'], 'readwrite');
      const card = (await change.objectStore('cards').get(id)) as SavedCard | undefined;
      const photos = new Map<string, StoredPhoto>();
      for (const photo of card ? photosOf(card.design) : []) {
        const stored = (await change.objectStore('photos').get(photo)) as StoredPhoto | undefined;
        if (stored) photos.set(photo, stored);
      }
      await change.objectStore('cards').delete(id);
      await tidy(change);
      await change.done;
      return card && { card, photos };
    },

    /** Brings the photos of a card into memory. One that is lost leaves a grey place. */
    async recall(design: Design): Promise<void> {
      const db = await open();
      for (const id of photosOf(design)) {
        if (photoOf(id)) continue;
        const stored = (await db.get('photos', id)) as StoredPhoto | undefined;
        if (stored) {
          await recallPhoto(id, new Blob([stored.bytes], { type: stored.type })).catch(() => null);
        }
      }
    },
  };
};
export const cardStore = createCardStore('rojan-cards');

/** Photos that no card shows any more are deleted. */
async function tidy(change: IDBPTransaction<unknown, string[], 'readwrite'>): Promise<void> {
  const cards = (await change.objectStore('cards').getAll()) as SavedCard[];
  const used = new Set(cards.flatMap(({ design }) => photosOf(design)));
  const photos = change.objectStore('photos');
  for (const id of await photos.getAllKeys()) {
    if (!used.has(String(id))) await photos.delete(id);
  }
}

export const isKnown = ({ occasion, format, design }: SavedCard): boolean =>
  OCCASIONS.includes(occasion) &&
  format in FORMATS &&
  Object.hasOwn(MOTIFS, design.motif) &&
  design.parts.every(
    (part) =>
      part.kind === 'text' ||
      (part.kind === 'sticker' && Object.hasOwn(STICKERS, part.sticker)) ||
      (part.kind === 'photo' && Object.hasOwn(FRAMES, part.frame)),
  );
