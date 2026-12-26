import { drawStory, drawText, fontsFor, FORMATS, paperOf, setText, type Format } from '../card';
import { at, HEIGHT, sky, WIDTH, type Context } from '../draw';
import type { FontId } from '../fonts';
import { MOTIFS } from '../motifs';
import { stickerOf } from '../stickers';
import { heightOf, inkOf, readableOn, type Design, type DesignPart } from './model';

const newCanvas = (width: number, height: number) => {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [width, height];
  return canvas;
};

let ruler: Context | undefined;
/** Something to measure texts with, without a card. */
export const measuring = (): Context => (ruler ??= newCanvas(1, 1).getContext('2d')!);

/** Width and height of a part before it is turned. */
export function extentOf(part: DesignPart): { width: number; height: number } {
  if (part.kind === 'sticker') return { width: part.size, height: heightOf(part) };
  const { widest, height } = setText(measuring(), part.text || ' ', part, part.width);
  // An empty text can still be found.
  return { width: Math.max(widest, part.size), height };
}

let plain: { readonly key: string; readonly canvas: HTMLCanvasElement } | undefined;
/** What is behind all parts. */
export function groundOf({ motif, palette, ground }: Design): HTMLCanvasElement {
  if (ground === 'motif') return paperOf(motif, palette);
  const key = `${ground}-${motif}-${palette}`;
  if (plain?.key !== key) {
    const canvas = newCanvas(WIDTH, HEIGHT);
    const { paper, panel } = MOTIFS[motif].palettes[palette]!;
    // Where the text has a panel, its colors are made for that.
    sky(canvas.getContext('2d')!, ground !== 'paper' ? [ground] : panel ? [panel] : paper);
    plain = { key, canvas };
  }
  return plain.canvas;
}

export function drawPart(ctx: Context, design: Design, part: DesignPart): void {
  at(ctx, part.x, part.y, part.angle, () => {
    if (part.kind === 'sticker') {
      const { width, paint } = stickerOf(part.sticker);
      const scale = part.size / width;
      ctx.scale(part.mirrored ? -scale : scale, scale);
      paint(ctx);
      return;
    }
    if (!part.text.trim()) return;
    const set = setText(ctx, part.text, part, part.width);
    const color = inkOf(design, part.color);
    if (part.shadow) {
      ctx.shadowColor = readableOn(color) === '#ffffff' ? '#ffffffd0' : '#000000b0';
      ctx.shadowBlur = part.size * 0.25;
    }
    drawText(ctx, set, { x: 0, top: -set.height / 2, align: part.align, color });
  });
}

export function drawDesign(ctx: Context, design: Design): void {
  ctx.drawImage(groundOf(design), 0, 0);
  for (const part of design.parts) drawPart(ctx, design, part);
}

/** The finished picture, in the size of its format. */
export function pictureOf(design: Design, format: Format): Promise<Blob> {
  const { width, height } = FORMATS[format];
  const canvas = newCanvas(width, height);
  const ctx = canvas.getContext('2d')!;
  if (format === 'story') drawStory(ctx, groundOf(design), () => drawDesign(ctx, design));
  else drawDesign(ctx, design);
  return blobOf(canvas);
}
export const blobOf = (canvas: HTMLCanvasElement): Promise<Blob> =>
  new Promise((resolve, reject) =>
    canvas.toBlob((data) => (data ? resolve(data) : reject(new Error('No picture'))), 'image/png'),
  );

export const fontsOf = ({ parts }: Design): readonly FontId[] => [
  ...new Set(parts.flatMap((part) => (part.kind === 'text' ? fontsFor(part.font) : []))),
];
