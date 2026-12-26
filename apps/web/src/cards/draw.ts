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

/** Draws something four times, as in a mirror from left to right and from top to bottom. */
export function quarters(ctx: Context, draw: () => void): void {
  for (const [x, y] of [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ] as const) {
    ctx.save();
    ctx.translate(x < 0 ? WIDTH : 0, y < 0 ? HEIGHT : 0);
    ctx.scale(x, y);
    draw();
    ctx.restore();
  }
}

/** An oval with round bays, as in the middle of a carpet. */
export function lobes(
  ctx: Context,
  [x, y, rx, ry]: readonly [number, number, number, number],
  count: number,
  depth: number,
): void {
  ctx.beginPath();
  for (let i = 0; i < 360; i += 1) {
    const angle = (i / 360) * TAU;
    const far = 1 - depth + depth * Math.abs(Math.cos((count * angle) / 2)) ** 0.7;
    ctx.lineTo(x + Math.cos(angle) * rx * far, y + Math.sin(angle) * ry * far);
  }
  ctx.closePath();
}

/** The lotus flower of carpets and book paintings, seen from the side. It grows upwards. */
export function palmette(ctx: Context, r: number, colors: readonly [string, string, string]): void {
  const [outer, inner, heart] = colors;
  for (const [size, color, count] of [
    [1, outer, 4],
    [0.72, inner, 3],
    [0.44, heart, 2],
  ] as const) {
    for (let i = count; i >= 0; i -= 1) {
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(0, -r * 0.1);
        ctx.rotate((side * i * 1.75) / count);
        leaf(ctx, r * size * (1 - (i / count) * 0.38), r * size * 0.3, color);
        ctx.restore();
      }
    }
  }
  disc(ctx, 0, -r * 0.08, r * 0.13, outer);
}

/** The curled stem of Persian ornaments, with small leaves and an end in the middle. */
export function tendril(
  ctx: Context,
  [x, y, r]: readonly [number, number, number],
  {
    turn = 0,
    side = 1,
    color,
    leaves = color,
  }: {
    turn?: number;
    side?: 1 | -1;
    color: string;
    leaves?: string;
  },
): void {
  at(ctx, x, y, turn, () => {
    ctx.scale(1, side);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, r * 0.045);
    ctx.lineCap = 'round';
    const point = (t: number) => {
      const angle = t * TAU * 1.45;
      const far = r * (1 - t * 0.82);
      return [Math.cos(angle) * far, Math.sin(angle) * far, angle] as const;
    };
    ctx.beginPath();
    for (let t = 0; t <= 1; t += 0.02) {
      const [px, py] = point(t);
      ctx.lineTo(px, py);
    }
    ctx.stroke();
    for (let i = 1; i < 11; i += 1) {
      const t = i / 11.5;
      const [px, py, angle] = point(t);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angle + (i % 2 === 0 ? 2.5 : 3.8));
      leaf(ctx, r * 0.3 * (1.1 - t * 0.6), r * 0.1, leaves);
      ctx.restore();
    }
  });
}

/** A rose with many petals, seen from the front. */
export function rose(
  ctx: Context,
  [x, y, r]: readonly [number, number, number],
  [dark, color, light]: readonly [string, string, string],
  turn = 0,
): void {
  at(ctx, x, y, turn, () => {
    const petal = (far: number, size: number, angle: number) => {
      ctx.save();
      ctx.rotate(angle);
      ctx.translate(0, -far);
      const fill = ctx.createRadialGradient(0, size * 0.55, size * 0.1, 0, 0, size);
      fill.addColorStop(0, dark);
      fill.addColorStop(0.62, color);
      fill.addColorStop(1, light);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.ellipse(0, 0, size, size * 0.78, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    };
    for (const [far, size, count, shift] of [
      [0.55, 0.5, 6, 0],
      [0.4, 0.43, 5, 0.4],
      [0.26, 0.34, 5, 0.1],
      [0.13, 0.25, 4, 0.5],
    ] as const) {
      for (let i = 0; i < count; i += 1) petal(r * far, r * size, ((i + shift) / count) * TAU);
    }
    // The petals in the middle are still closed.
    ctx.strokeStyle = dark;
    ctx.lineWidth = r * 0.05;
    ctx.lineCap = 'round';
    disc(ctx, 0, 0, r * 0.2, color);
    ctx.beginPath();
    for (let t = 0; t <= 1; t += 0.05) {
      const far = r * 0.19 * (1 - t);
      ctx.lineTo(Math.cos(t * TAU * 1.6) * far, Math.sin(t * TAU * 1.6) * far);
    }
    ctx.stroke();
  });
}

/** Hills from one side to the other, down to the end of the paper. */
export function hills(
  ctx: Context,
  y: number,
  { height, length, shift = 0 }: { height: number; length: number; shift?: number },
  fill: string | CanvasGradient,
): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, HEIGHT);
  for (let x = 0; x <= WIDTH; x += 15) {
    const wave = Math.sin(x / length + shift) + 0.35 * Math.sin((x / length) * 2.3 + shift * 2);
    ctx.lineTo(x, y - wave * height);
  }
  ctx.lineTo(WIDTH, HEIGHT);
  ctx.fill();
}

/** A bird far away. */
export function gull(ctx: Context, x: number, y: number, r: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = r * 0.16;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r, y - r * 0.25);
  ctx.quadraticCurveTo(x - r * 0.45, y - r * 0.6, x, y);
  ctx.quadraticCurveTo(x + r * 0.45, y - r * 0.6, x + r, y - r * 0.25);
  ctx.stroke();
}
