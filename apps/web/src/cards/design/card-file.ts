import { FORMATS } from '../card';
import { HEIGHT, WIDTH } from '../draw';
import { FONT_IDS } from '../fonts';
import { photosOf } from './model';
import { isKnown, type SavedCard, type StoredPhoto } from './store';

/** The cards of a device in a file of their own: photos would make the normal backup very large. */
const FORMAT = 'rojan-cards';
/** Raise this when an older app could misread a new file. */
const VERSION = 1;
/** A photo has at most 1800 points on its longer side, so this is far more than one needs. */
const LONGEST_PHOTO = 20_000_000;
const LONGEST_THUMBNAIL = 500_000;
const MOST_PARTS = 500;
const LONGEST_TEXT = 5000;

export interface CardFile {
  readonly cards: readonly SavedCard[];
  readonly photos: ReadonlyMap<string, StoredPhoto>;
}
export type CardFileProblem = 'not-cards' | 'newer-version';

/** In pieces, because a function takes only so many arguments. */
function toBase64(bytes: ArrayBuffer): string {
  const all = new Uint8Array(bytes);
  let text = '';
  for (let i = 0; i < all.length; i += 0x8000) {
    text += String.fromCharCode(...all.subarray(i, i + 0x8000));
  }
  return btoa(text);
}

export const writeCards = ({ cards, photos }: CardFile, createdAt: string): string =>
  JSON.stringify({
    format: FORMAT,
    version: VERSION,
    createdAt,
    cards,
    photos: Object.fromEntries(
      [...photos].map(([id, { type, bytes }]) => [id, { type, data: toBase64(bytes) }]),
    ),
  });

type Raw = Record<string, unknown>;
const isRaw = (value: unknown): value is Raw =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const within = (value: unknown, least: number, most: number): boolean =>
  typeof value === 'number' && value >= least && value <= most;
const isId = (value: unknown): value is string =>
  typeof value === 'string' && /^[\w-]{1,64}$/.test(value);
const isColor = (value: unknown): boolean =>
  typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);

const isCrop = (crop: unknown): boolean =>
  isRaw(crop) &&
  within(crop['zoom'], 1, 100) &&
  within(crop['x'], -1, 1) &&
  within(crop['y'], -1, 1) &&
  [0, 1, 2, 3].includes(crop['quarter'] as number);

function isPart(part: unknown): boolean {
  if (!isRaw(part) || !isId(part['id'])) return false;
  const placed =
    within(part['x'], 0, WIDTH) &&
    within(part['y'], 0, HEIGHT) &&
    within(part['angle'], -100, 100) &&
    within(part['size'], 1, 5000);
  if (!placed) return false;
  if (part['kind'] === 'text') {
    return (
      typeof part['text'] === 'string' &&
      part['text'].length <= LONGEST_TEXT &&
      (FONT_IDS as readonly unknown[]).includes(part['font']) &&
      within(part['width'], 1, 5000) &&
      ['left', 'center', 'right'].includes(part['align'] as string) &&
      (part['color'] === 'ink' || part['color'] === 'accent' || isColor(part['color'])) &&
      typeof part['shadow'] === 'boolean' &&
      ['undefined', 'string'].includes(typeof part['role'])
    );
  }
  if (part['kind'] === 'sticker') {
    return typeof part['sticker'] === 'string' && typeof part['mirrored'] === 'boolean';
  }
  return (
    part['kind'] === 'photo' &&
    isId(part['photo']) &&
    typeof part['frame'] === 'string' &&
    isCrop(part['crop'])
  );
}

/** The file may come from anywhere, so nothing in it is trusted. */
function isCard(value: unknown): value is SavedCard {
  if (!isRaw(value) || !isRaw(value['design'])) return false;
  const { design } = value;
  const { photo, parts, ground } = design;
  const whole =
    isId(value['id']) &&
    within(value['changed'], 0, 8.64e15) &&
    typeof value['occasion'] === 'string' &&
    typeof value['format'] === 'string' &&
    Object.hasOwn(FORMATS, value['format']) &&
    typeof value['thumbnail'] === 'string' &&
    value['thumbnail'].length <= LONGEST_THUMBNAIL &&
    /^data:image\/(png|jpeg|webp);base64,[\w+/=]*$/.test(value['thumbnail']) &&
    typeof design['motif'] === 'string' &&
    [0, 1, 2].includes(design['palette'] as number) &&
    (['motif', 'paper', 'photo'].includes(ground as string) || isColor(ground)) &&
    (photo === undefined ||
      (isRaw(photo) &&
        isId(photo['id']) &&
        isCrop(photo['crop']) &&
        within(photo['veil'], 0, 1))) &&
    Array.isArray(parts) &&
    parts.length <= MOST_PARTS &&
    parts.every(isPart);
  // Only now is it safe to look at the names of motifs, stickers and frames.
  return whole && isKnown(value as unknown as SavedCard);
}

function photoFrom(value: unknown): StoredPhoto | undefined {
  if (!isRaw(value)) return undefined;
  const { type, data } = value;
  if (typeof type !== 'string' || !/^image\/(png|jpeg|webp)$/.test(type)) return undefined;
  if (typeof data !== 'string' || data.length > LONGEST_PHOTO) return undefined;
  try {
    return { type, bytes: Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer };
  } catch {
    return undefined;
  }
}

/** What can be read. "skipped" counts the cards that this version does not understand. */
export function readCards(
  text: string,
): (CardFile & { readonly skipped: number }) | { readonly problem: CardFileProblem } {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return { problem: 'not-cards' };
  }
  if (!isRaw(file) || file['format'] !== FORMAT || typeof file['version'] !== 'number') {
    return { problem: 'not-cards' };
  }
  if (file['version'] > VERSION) return { problem: 'newer-version' };
  if (!Array.isArray(file['cards'])) return { problem: 'not-cards' };
  const cards = file['cards'].filter(isCard);
  const stored = new Map(Object.entries(isRaw(file['photos']) ? file['photos'] : {}));
  const photos = new Map<string, StoredPhoto>();
  for (const id of new Set(cards.flatMap(({ design }) => photosOf(design)))) {
    const photo = photoFrom(stored.get(id));
    if (photo) photos.set(id, photo);
  }
  return { cards, photos, skipped: file['cards'].length - cards.length };
}
