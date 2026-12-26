import { HEIGHT, WIDTH, type Context } from './draw';
import { familyOf, type FontId } from './fonts';
import { MOTIFS, type MotifId } from './motifs';

export interface CardText {
  readonly greeting: string;
  readonly name: string;
  /** The age, or the new year. */
  readonly detail: string;
  readonly message: string;
  readonly from: string;
}
export const CARD_LINES = ['greeting', 'name', 'detail', 'message', 'from'] as const;

export interface CardDesign {
  readonly motif: MotifId;
  readonly palette: number;
  readonly font: FontId;
}

/** Sizes in relation to each other, and the space above, in lines. */
const STYLE = {
  greeting: { size: 88, bold: true, accent: false, gap: 0 },
  name: { size: 128, bold: true, accent: true, gap: 0.1 },
  detail: { size: 66, bold: true, accent: false, gap: 0.25 },
  message: { size: 50, bold: false, accent: false, gap: 0.6 },
  from: { size: 46, bold: false, accent: true, gap: 0.6 },
} as const;

const ARABIC = /[\u0600-\u06ff\u0750-\u077f\ufb50-\ufefc]/;
const LETTER = /\p{L}/u;
/** The first letter decides, as in a text field with dir="auto". */
export const directionOf = (text: string): 'rtl' | 'ltr' =>
  ARABIC.test(LETTER.exec(text)?.[0] ?? text) ? 'rtl' : 'ltr';

/** Breaks a text into lines. A word that is too long stays whole; the text then gets smaller. */
export function wrap(text: string, width: number, measure: (line: string) => number): string[] {
  return text
    .trim()
    .split(/\n/)
    .flatMap((paragraph) => {
      const lines: string[] = [];
      let line = '';
      for (const word of paragraph.trim().split(/\s+/)) {
        const longer = line ? `${line} ${word}` : word;
        if (line && measure(longer) > width) {
          lines.push(line);
          line = word;
        } else line = longer;
      }
      return [...lines, line];
    });
}

/**
 * The parts of a line between the characters that keep Persian letters apart. Some fonts lack this
 * character, and Safari then takes the letters next to it from another font. The parts do not touch
 * each other, so they can be drawn one by one.
 */
export const partsOf = (line: string): readonly string[] =>
  directionOf(line) === 'rtl' ? line.split('\u200c').filter(Boolean) : [line];

const widthOf = (ctx: Context, line: string): number =>
  partsOf(line).reduce((sum, part) => sum + ctx.measureText(part).width, 0);

/** The same number of lines, but of similar length, so that no word is left alone at the end. */
export function balanced(text: string, width: number, measure: (line: string) => number) {
  return text
    .trim()
    .split('\n')
    .flatMap((paragraph) => {
      let lines = wrap(paragraph, width, measure);
      for (let less = width * 0.95; lines.length > 1 && less > width * 0.4; less -= width * 0.05) {
        const next = wrap(paragraph, less, measure);
        if (next.length > lines.length || next.some((line) => measure(line) > less)) break;
        lines = next;
      }
      return lines;
    });
}

export type CardLine = (typeof CARD_LINES)[number];

/** A text with the breaks and the font that it is drawn with. */
export interface SetText {
  readonly lines: readonly string[];
  readonly font: string;
  /** The height of one line. */
  readonly line: number;
  readonly height: number;
  /** The width of the longest line. */
  readonly widest: number;
}

/** Sets a text in lines that fit the width. The size is that of Latin letters. */
export function setText(
  ctx: Context,
  text: string,
  look: { readonly font: FontId; readonly size: number; readonly role?: CardLine | undefined },
  width: number,
): SetText {
  // Nastaliq is written downhill, so it needs far more height, and smaller letters. Its digits have
  // the shapes of Urdu, so lines with digits get the classic font.
  const arabic = ARABIC.test(text);
  const family =
    look.font === 'calligraphy' && arabic && /[\d۰-۹]/.test(text) ? 'classic' : look.font;
  const nastaliq = family === 'calligraphy' && arabic;
  const size = look.size * (nastaliq ? 0.78 : family === 'classic' && arabic ? 1.2 : 1);
  const line = size * (nastaliq ? 2.25 : look.role === 'message' ? 1.5 : 1.35);
  const bold = look.role ? STYLE[look.role].bold : true;
  const font = `${bold && family === 'modern' ? 750 : 400} ${size}px ${familyOf(family)}`;
  ctx.font = font;
  const lines = balanced(text, width, (part) => widthOf(ctx, part));
  const widest = Math.max(...lines.map((part) => widthOf(ctx, part)));
  return { lines, font, line, height: line * lines.length, widest };
}

export type Align = 'left' | 'center' | 'right';

/** Draws a text around x, from the top down. */
export function drawText(
  ctx: Context,
  { lines, font, line, widest }: SetText,
  { x, top, align, color }: { x: number; top: number; align: Align; color: string },
): void {
  ctx.textBaseline = 'middle';
  ctx.font = font;
  ctx.fillStyle = color;
  lines.forEach((text, i) => {
    const direction = directionOf(text);
    ctx.direction = direction;
    ctx.textAlign = direction === 'rtl' ? 'right' : 'left';
    const width = widthOf(ctx, text);
    const left =
      align === 'center'
        ? x - width / 2
        : align === 'left'
          ? x - widest / 2
          : x + widest / 2 - width;
    let from = direction === 'rtl' ? left + width : left;
    for (const part of partsOf(text)) {
      ctx.fillText(part, from, top + line * (i + 0.5));
      // The next part stands behind this one.
      from += (direction === 'rtl' ? -1 : 1) * ctx.measureText(part).width;
    }
  });
}

export interface Block {
  readonly key: CardLine;
  readonly text: string;
  readonly size: number;
  /** From the top of the first block. */
  readonly y: number;
  readonly set: SetText;
}

/** Puts the texts below each other, as large as the box of the motif allows. */
export function arrange(ctx: Context, { motif, font }: CardDesign, text: CardText) {
  const box = MOTIFS[motif].text;
  const place = (scale: number) => {
    const blocks: Block[] = [];
    let y = 0;
    for (const key of CARD_LINES) {
      const value = text[key].trim();
      if (!value) continue;
      const size = STYLE[key].size * scale;
      const set = setText(ctx, value, { font, size, role: key }, box.w);
      if (blocks.length > 0) y += STYLE[key].gap * size;
      blocks.push({ key, text: value, size, y, set });
      y += set.height;
    }
    return { blocks, height: y, widest: Math.max(0, ...blocks.map(({ set }) => set.widest)) };
  };
  // A short text does not have to fill the box.
  let scale = 1.4;
  let found = place(scale);
  while ((found.height > box.h || found.widest > box.w) && scale > 0.2) {
    scale -= 0.04;
    found = place(scale);
  }
  return { blocks: found.blocks, box, top: box.y + (box.h - found.height) / 2 };
}

export const isAccent = (key: CardLine): boolean => STYLE[key].accent;

/** The fonts that a text needs in a style; see the digits above. */
export const fontsFor = (font: FontId): readonly FontId[] =>
  font === 'calligraphy' ? ['calligraphy', 'classic'] : [font];

/** For a card, and for the high pictures of a status or story. */
export const FORMATS = {
  card: { width: WIDTH, height: HEIGHT },
  story: { width: 1080, height: 1920 },
} as const;
export type Format = keyof typeof FORMATS;

let paper: { readonly key: string; readonly canvas: HTMLCanvasElement } | undefined;
/** The motif alone. It is kept, because it stays the same while somebody types. */
export function paperOf(motif: MotifId, palette: number): HTMLCanvasElement {
  const key = `${motif}-${palette}`;
  if (paper?.key !== key) {
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    MOTIFS[motif].paint(canvas.getContext('2d')!, MOTIFS[motif].palettes[palette]!);
    paper = { key, canvas };
  }
  return paper.canvas;
}

export function drawCard(ctx: Context, design: CardDesign, text: CardText): void {
  const { ink, accent } = MOTIFS[design.motif].palettes[design.palette]!;
  ctx.drawImage(paperOf(design.motif, design.palette), 0, 0);
  const { blocks, box, top } = arrange(ctx, design, text);
  for (const { key, set, y } of blocks) {
    const color = isAccent(key) ? accent : ink;
    drawText(ctx, set, { x: box.x, top: top + y, align: 'center', color });
  }
}

let backdrop: { readonly paper: HTMLCanvasElement; readonly soft: HTMLCanvasElement } | undefined;
/** The colors of a card, out of focus. They are kept like the paper. */
function backdropOf(sharp: HTMLCanvasElement): HTMLCanvasElement {
  const { width, height } = FORMATS.story;
  if (backdrop?.paper === sharp) return backdrop.soft;
  // Halved to a tiny copy and doubled again, a picture gets soft. Safari has no filter for that.
  const resized = (source: HTMLCanvasElement, w: number, h: number, from = 0) => {
    const copy = document.createElement('canvas');
    [copy.width, copy.height] = [w, h];
    const cut = source.width - 2 * from;
    copy.getContext('2d')!.drawImage(source, from, 0, cut, source.height, 0, 0, w, h);
    return copy;
  };
  const beside = (WIDTH - (HEIGHT * width) / height) / 2;
  let soft = resized(sharp, width / 2, height / 2, beside);
  while (soft.width > 12)
    soft = resized(soft, Math.ceil(soft.width / 2), Math.ceil(soft.height / 2));
  while (soft.width < width / 2) soft = resized(soft, soft.width * 2, soft.height * 2);
  backdrop = { paper: sharp, soft };
  return soft;
}

/** The card in front of its own colors. */
export function drawStory(ctx: Context, sharp: HTMLCanvasElement, draw: () => void): void {
  const { width, height } = FORMATS.story;
  ctx.drawImage(backdropOf(sharp), 0, 0, width, height);
  ctx.fillStyle = '#0000002e';
  ctx.fillRect(0, 0, width, height);
  const scale = 0.9;
  ctx.save();
  ctx.translate((width - WIDTH * scale) / 2, (height - HEIGHT * scale) / 2);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.roundRect(0, 0, WIDTH, HEIGHT, 48);
  ctx.save();
  ctx.shadowColor = '#00000066';
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 20;
  ctx.fill();
  ctx.restore();
  ctx.clip();
  draw();
  ctx.restore();
}
