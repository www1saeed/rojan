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
export type DesignPart = TextPart | StickerPart;

export interface Design {
  readonly motif: MotifId;
  readonly palette: number;
  /** The whole motif, only its paper, or one color. */
  readonly ground: 'motif' | 'paper' | `#${string}`;
  /** From the back to the front. */
  readonly parts: readonly DesignPart[];
}

export const newId = (): string => crypto.randomUUID();

export const SIZES = { text: [20, 360], sticker: [40, 1300] } as const;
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

export const heightOf = (part: StickerPart): number => {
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
  return ground === 'motif' || ground === 'paper'
    ? MOTIFS[motif].palettes[palette]![color]
    : readableOn(ground);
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
