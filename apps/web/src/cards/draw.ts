/** Small tools for the motifs of the cards. All of them draw with the same size of paper. */
export const WIDTH = 1080;
export const HEIGHT = 1350;
export const TAU = Math.PI * 2;

export type Context = CanvasRenderingContext2D;
/** Numbers from 0 to 1 that look random, but are the same every time: a card must not change. */
export type Random = () => number;

export function randomFrom(seed: number): Random {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const between = (random: Random, from: number, to: number): number =>
  from + random() * (to - from);
export const pick = <T>(random: Random, list: readonly T[]): T =>
  list[Math.floor(random() * list.length)]!;

/** Draws at a place of its own, and leaves everything else as it was. */
export function at(ctx: Context, x: number, y: number, angle: number, draw: () => void): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  draw();
  ctx.restore();
}

export function sky(ctx: Context, colors: readonly string[]): void {
  const fill = ctx.createLinearGradient(0, 0, WIDTH * 0.25, HEIGHT);
  colors.forEach((color, i) => fill.addColorStop(i / Math.max(1, colors.length - 1), color));
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

export function disc(ctx: Context, x: number, y: number, r: number, fill: string | CanvasGradient) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** Light that fades to nothing. */
export function glow(ctx: Context, x: number, y: number, r: number, color: string, strength = 1) {
  const fill = ctx.createRadialGradient(x, y, 0, x, y, r);
  fill.addColorStop(0, color);
  fill.addColorStop(1, `${color}00`);
  ctx.save();
  ctx.globalAlpha *= strength;
  disc(ctx, x, y, r, fill);
  ctx.restore();
}

export function polygon(ctx: Context, points: readonly (readonly [number, number])[]): void {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
}

/** A leaf or petal that grows upwards from the origin. */
export function leaf(ctx: Context, length: number, width: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-width, -length * 0.35, -width * 0.7, -length * 0.85, 0, -length);
  ctx.bezierCurveTo(width * 0.7, -length * 0.85, width, -length * 0.35, 0, 0);
  ctx.fill();
}

export function flower(
  ctx: Context,
  [x, y, r]: readonly [number, number, number],
  colors: { outer: string; inner: string; heart: string },
  petals = 8,
  turn = 0,
): void {
  at(ctx, x, y, turn, () => {
    for (const [scale, color, shift] of [
      [1, colors.outer, 0],
      [0.68, colors.inner, 0.5],
    ] as const) {
      for (let i = 0; i < petals; i += 1) {
        ctx.save();
        ctx.rotate(((i + shift) / petals) * TAU);
        leaf(ctx, r * scale, (r * scale * 2.6) / petals, color);
        ctx.restore();
      }
    }
    disc(ctx, 0, 0, r * 0.2, colors.heart);
    ctx.fillStyle = colors.inner;
    for (let i = 0; i < 9; i += 1) {
      const angle = (i / 9) * TAU;
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * r * 0.13, Math.sin(angle) * r * 0.13, r * 0.025, 0, TAU);
      ctx.fill();
    }
  });
}

/** A star with four long rays. */
export function sparkle(ctx: Context, x: number, y: number, r: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * TAU;
    const next = angle + TAU / 4;
    ctx.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
    ctx.quadraticCurveTo(x, y, x + Math.cos(next) * r, y + Math.sin(next) * r);
  }
  ctx.fill();
}

/** Two squares on top of each other: the star of Persian tiles. */
export function star8(ctx: Context, x: number, y: number, r: number, turn = 0): void {
  const inner = (r * Math.cos(TAU / 8)) / Math.cos(TAU / 16);
  polygon(
    ctx,
    Array.from({ length: 16 }, (_, i) => {
      const angle = turn + (i / 16) * TAU;
      const radius = i % 2 === 0 ? r : inner;
      return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius] as const;
    }),
  );
}
