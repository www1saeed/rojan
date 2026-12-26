import {
  arrange,
  isAccent,
  type Align,
  type CardDesign,
  type CardLine,
  type CardText,
} from '../card';
import { HEIGHT, WIDTH, type Context } from '../draw';
import type { FontId } from '../fonts';
import { MOTIFS, type MotifId } from '../motifs';
import { stickerOf, type StickerId } from '../stickers';
import { frameOf, type FrameId } from './frames';
import { aspectOf, type Crop } from './photos';

/** A color of the card, which changes with its palette, or one of its own. */
export type Ink = 'ink' | 'accent' | `#${string}`;

interface Part {
  readonly id: string;
  /** The middle, in points of the card. */
  readonly x: number;
  readonly y: number;
  /** In radians, clockwise. */
  readonly angle: number;
}
export interface TextPart extends Part {
  readonly kind: 'text';
  readonly text: string;
  readonly font: FontId;
  readonly size: number;
  /** Lines break here. */
  readonly width: number;
  readonly align: Align;
  readonly color: Ink;
  readonly shadow: boolean;
  /** What the text was on the card that the design began with. */
  readonly role?: CardLine;
}
export interface StickerPart extends Part {
  readonly kind: 'sticker';
  readonly sticker: StickerId;
  /** The width. */
  readonly size: number;
  readonly mirrored: boolean;
}
export interface PhotoPart extends Part {
  readonly kind: 'photo';
  /** The photo is kept apart from the design, see "photos.ts". */
  readonly photo: string;
  readonly crop: Crop;
  readonly frame: FrameId;
  /** The width of the frame. */
  readonly size: number;
}
export type DesignPart = TextPart | StickerPart | PhotoPart;

export interface Design {
  readonly motif: MotifId;
  readonly palette: number;
  /** The whole motif, only its paper, a photo, or one color. */
  readonly ground: 'motif' | 'paper' | 'photo' | `#${string}`;
  /** The photo of the background, which stays known when another one is tried. */
  readonly photo?: {
    readonly id: string;
    readonly crop: Crop;
    /** How much of the paper lies over it, from 0 to 1, so that the text can be read. */
    readonly veil: number;
  };
  /** From the back to the front. */
  readonly parts: readonly DesignPart[];
}

export const newId = (): string => crypto.randomUUID();

export const SIZES = { text: [20, 360], sticker: [40, 1300], photo: [100, 1500] } as const;
const clamp = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, value));

/** The card as it is, but with parts that can be moved. */
export function designOf(ctx: Context, card: CardDesign, text: CardText): Design {
  const { blocks, box, top } = arrange(ctx, card, text);
  return {
    motif: card.motif,
    palette: card.palette,
    ground: 'motif',
    parts: blocks.map(({ key, text: value, size, y, set }) => ({
      id: newId(),
      kind: 'text',
      role: key,
      text: value,
      font: card.font,
      size,
      width: box.w,
      align: 'center',
      color: isAccent(key) ? 'accent' : 'ink',
      shadow: false,
      x: box.x,
      y: top + y + set.height / 2,
      angle: 0,
    })),
  };
}

/** Parts stay on the card, at least with their middle. */
export const moved = <T extends DesignPart>(part: T, x: number, y: number): T => ({
  ...part,
  x: clamp(x, 0, WIDTH),
  y: clamp(y, 0, HEIGHT),
});
/** Texts grow with their lines, so that the breaks stay. */
export function resized<T extends DesignPart>(part: T, size: number): T {
  const [least, most] = SIZES[part.kind];
  const next = clamp(size, least, most);
  return part.kind === 'text'
    ? { ...part, size: next, width: clamp((part.width * next) / part.size, 80, 3000) }
    : { ...part, size: next };
}
/** Between -180 and 180 degrees. Close to a straight line, it becomes one. */
export function turned<T extends DesignPart>(part: T, angle: number, catches = true): T {
  let next = Math.atan2(Math.sin(angle), Math.cos(angle));
  const quarter = Math.round(next / (Math.PI / 2)) * (Math.PI / 2);
  if (catches && Math.abs(next - quarter) < 0.06) next = quarter;
  return { ...part, angle: next };
}

const CATCH = 14;
/** Close to the middle of the card, a part goes there. Tells which lines it has caught. */
export function caught<T extends DesignPart>(part: T) {
  const x = Math.abs(part.x - WIDTH / 2) < CATCH;
  const y = Math.abs(part.y - HEIGHT / 2) < CATCH;
  return {
    part: { ...part, x: x ? WIDTH / 2 : part.x, y: y ? HEIGHT / 2 : part.y },
    lines: { x, y },
  };
}

export const heightOf = (part: StickerPart | PhotoPart): number => {
  if (part.kind === 'photo') {
    return part.size * (frameOf(part.frame).aspect ?? aspectOf(part.photo, part.crop));
  }
  const { width, height } = stickerOf(part.sticker);
  return (part.size * height) / width;
};

/** Black or white, whichever can be read better on a color. */
export function readableOn(color: string): '#1d1d1d' | '#ffffff' {
  const [r, g, b] = [1, 3, 5].map((i) => (parseInt(color.slice(i, i + 2), 16) / 255) ** 2.2);
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! > 0.18 ? '#1d1d1d' : '#ffffff';
}
export function inkOf({ motif, palette, ground }: Design, color: Ink): string {
  if (color !== 'ink' && color !== 'accent') return color;
  return ground.startsWith('#') ? readableOn(ground) : MOTIFS[motif].palettes[palette]![color];
}

/** Puts a part one step to the front or to the back. */
export function shifted(parts: readonly DesignPart[], id: string, by: 1 | -1) {
  const from = parts.findIndex((part) => part.id === id);
  const to = from + by;
  if (from < 0 || to < 0 || to >= parts.length) return parts;
  const next = [...parts];
  [next[from], next[to]] = [next[to]!, next[from]!];
  return next;
}

/** The photos that a design needs. */
export const photosOf = ({ parts, photo }: Design): readonly string[] => [
  ...new Set([
    ...parts.flatMap((part) => (part.kind === 'photo' ? [part.photo] : [])),
    ...(photo ? [photo.id] : []),
  ]),
];

/** Puts a photo behind everything, with light or shadow around the letters. */
export const withGround = (design: Design, id: string, crop: Crop): Design => ({
  ...design,
  ground: 'photo',
  photo: { id, crop, veil: 0.5 },
  parts: design.parts.map((part) => (part.kind === 'text' ? { ...part, shadow: true } : part)),
});
