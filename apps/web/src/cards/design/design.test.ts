import { describe, expect, it } from 'vitest';
import { HEIGHT, WIDTH } from '../draw';
import { MOTIFS } from '../motifs';
import { STICKER_IDS, stickerOf } from '../stickers';
import { follow, type History, type Step } from './history';
import {
  caught,
  inkOf,
  moved,
  photosOf,
  readableOn,
  resized,
  shifted,
  turned,
  withGround,
  type Design,
  type PhotoPart,
  type StickerPart,
  type TextPart,
} from './model';
import { cover, WHOLE } from './photos';
import { DESIGN_TEXTS } from './texts';

const place = { x: 300, y: 400, angle: 0 };
const text: TextPart = {
  ...place,
  id: 'a',
  kind: 'text',
  text: 'Hello',
  font: 'modern',
  size: 100,
  width: 800,
  align: 'center',
  color: 'ink',
  shadow: false,
};
const rose: StickerPart = {
  ...place,
  id: 'b',
  kind: 'sticker',
  sticker: 'rose',
  size: 200,
  mirrored: false,
};

describe('parts of a design', () => {
  it('stay on the card', () => {
    expect(moved(rose, -50, 9999)).toMatchObject({ x: 0, y: HEIGHT });
    expect(moved(rose, 10, 20)).toMatchObject({ x: 10, y: 20 });
  });

  it('keep their line breaks when they grow', () => {
    expect(resized(text, 150)).toMatchObject({ size: 150, width: 1200 });
    expect(resized(text, 1).size).toBe(20);
    expect(resized(rose, 99999).size).toBe(1300);
  });

  it('turn to a straight line when they are close to one', () => {
    expect(turned(rose, 0.05).angle).toBe(0);
    expect(turned(rose, Math.PI / 2 - 0.04).angle).toBeCloseTo(Math.PI / 2);
    expect(turned(rose, 0.05, false).angle).toBeCloseTo(0.05);
    expect(turned(rose, 3 * Math.PI + 0.5).angle).toBeCloseTo(0.5 - Math.PI);
  });

  it('go to the middle when they are close to it', () => {
    expect(caught({ ...rose, x: WIDTH / 2 + 9, y: 100 })).toEqual({
      part: { ...rose, x: WIDTH / 2, y: 100 },
      lines: { x: true, y: false },
    });
  });

  it('change their order, but not beyond the ends', () => {
    const parts = [text, rose];
    expect(shifted(parts, 'a', 1).map(({ id }) => id)).toEqual(['b', 'a']);
    expect(shifted(parts, 'a', -1)).toBe(parts);
    expect(shifted(parts, 'b', 1)).toBe(parts);
  });

  it('take their color from the card, or what can be read on its own color', () => {
    const design: Design = { motif: 'night', palette: 1, ground: 'motif', parts: [] };
    expect(inkOf(design, 'accent')).toBe(MOTIFS.night.palettes[1].accent);
    expect(inkOf({ ...design, ground: '#fff5e0' }, 'accent')).toBe('#1d1d1d');
    expect(inkOf(design, '#123456')).toBe('#123456');
    expect(readableOn('#10204a')).toBe('#ffffff');
  });
});

describe('photos', () => {
  const wide = { width: 400, height: 200 };

  it('fill their frame without a gap', () => {
    expect(cover(wide, WHOLE, 100, 100)).toEqual({ scale: 0.5, x: 0, y: 0 });
    // At its edge, the photo ends with the frame: 200 points wide, 50 of them on each side.
    expect(cover(wide, { ...WHOLE, x: 1, y: 1 }, 100, 100)).toEqual({ scale: 0.5, x: 50, y: 0 });
    expect(cover(wide, { ...WHOLE, zoom: 2, y: -1 }, 100, 100)).toMatchObject({ scale: 1, y: -50 });
    // Lying on its side
    expect(cover(wide, { ...WHOLE, quarter: 1, y: 1 }, 100, 100)).toEqual({
      scale: 0.5,
      x: 0,
      y: 50,
    });
  });

  it('are known to the design, each of them once', () => {
    const photo = (id: string): PhotoPart => ({
      ...place,
      id,
      kind: 'photo',
      photo: 'p1',
      crop: WHOLE,
      frame: 'circle',
      size: 300,
    });
    const design: Design = {
      motif: 'night',
      palette: 0,
      ground: 'motif',
      parts: [photo('a'), text, photo('b')],
    };
    expect(photosOf(design)).toEqual(['p1']);
    const behind = withGround(design, 'p2', WHOLE);
    expect(photosOf(behind)).toEqual(['p1', 'p2']);
    // Letters on a photo need light or shadow around them.
    expect(behind.parts[1]).toMatchObject({ shadow: true });
    expect(inkOf(behind, 'ink')).toBe(MOTIFS.night.palettes[0].ink);
  });
});

describe('history', () => {
  const run = (...steps: Step<number>[]) =>
    steps.reduce<History<number>>(follow, { past: [], now: 0, future: [] });
  const to = (value: number, tag?: string): Step<number> => ({
    type: 'change',
    to: () => value,
    ...(tag ? { tag } : {}),
  });

  it('undoes and redoes', () => {
    expect(run(to(1), to(2), { type: 'undo' }).now).toBe(1);
    expect(run(to(1), to(2), { type: 'undo' }, { type: 'redo' }).now).toBe(2);
    expect(run({ type: 'undo' }).now).toBe(0);
    // A new change ends what could be redone.
    expect(run(to(1), { type: 'undo' }, to(5), { type: 'redo' }).now).toBe(5);
  });

  it('takes a movement as one step', () => {
    expect(run(to(1), to(2, 'move'), to(3, 'move'), { type: 'undo' }).now).toBe(1);
    expect(run(to(2, 'move'), { type: 'rest' }, to(3, 'move'), { type: 'undo' }).now).toBe(2);
    expect(run(to(2, 'move'), to(3, 'move'), { type: 'undo' }, { type: 'redo' }).now).toBe(3);
  });

  it('forgets nothing that is not a change', () => {
    expect(run(to(1), to(1)).past).toHaveLength(1);
  });
});

it('has a name in every language and a size for each sticker', () => {
  for (const id of STICKER_IDS) {
    const { width, height } = stickerOf(id);
    expect(Math.min(width, height)).toBeGreaterThan(0);
    for (const texts of Object.values(DESIGN_TEXTS)) expect(texts[`sticker.${id}`]).toBeTruthy();
  }
});
