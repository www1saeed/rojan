/** Figures that motifs and stickers share. */
import { at, between, disc, leaf, polygon, randomFrom, star8, TAU, type Context } from './draw';

type Four = readonly [string, string, string, string];

/** The bird of the poems, who sings for the rose. */
export function nightingale(ctx: Context, colors: readonly [string, string, string, string]): void {
  const [back, belly, wing, tip] = colors;
  // The tail
  for (const [angle, length] of [
    [2.18, 150],
    [2.06, 168],
    [1.95, 158],
  ] as const) {
    at(ctx, -62, 34, -angle, () => leaf(ctx, length, 17, wing));
    at(ctx, -62, 34, -angle, () => leaf(ctx, length * 0.8, 6, tip));
  }
  const fill = ctx.createLinearGradient(0, -90, 20, 80);
  fill.addColorStop(0, back);
  fill.addColorStop(0.5, back);
  fill.addColorStop(1, belly);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(-90, 48);
  ctx.bezierCurveTo(-60, -20, -5, -50, 22, -80);
  ctx.bezierCurveTo(38, -124, 104, -122, 108, -72);
  ctx.bezierCurveTo(112, -20, 92, 62, 14, 74);
  ctx.bezierCurveTo(-30, 80, -60, 66, -90, 48);
  ctx.fill();
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.moveTo(106, -62);
  ctx.bezierCurveTo(110, -10, 86, 58, 14, 74);
  ctx.bezierCurveTo(50, 30, 60, -20, 106, -62);
  ctx.fill();
  // The wing, feather by feather
  for (let i = 0; i < 6; i += 1) {
    at(ctx, 34 - i * 5, -26 + i * 6, -1.98 - i * 0.05, () => {
      leaf(ctx, 148 - i * 15, 24, i % 2 ? tip : wing);
      ctx.strokeStyle = `${back}88`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.lineTo(0, -12);
      ctx.lineTo(0, -120 + i * 14);
      ctx.stroke();
    });
  }
  ctx.fillStyle = '#4a3226';
  ctx.beginPath();
  ctx.moveTo(104, -92);
  ctx.lineTo(146, -80);
  ctx.lineTo(105, -70);
  ctx.fill();
  disc(ctx, 80, -86, 10, '#ffffff');
  disc(ctx, 82, -86, 7, '#1c1414');
  disc(ctx, 84, -89, 2.4, '#ffffff');
  ctx.strokeStyle = '#4a3226';
  ctx.lineWidth = 6;
  for (const x of [0, 26]) {
    ctx.beginPath();
    ctx.moveTo(x, 70);
    ctx.lineTo(x + 6, 104);
    ctx.stroke();
  }
}

export function gazelle(
  ctx: Context,
  x: number,
  y: number,
  size: number,
  side: 1 | -1,
  color: string,
) {
  at(ctx, x, y, 0, () => {
    ctx.scale(size * side, size);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-0.5, -0.58);
    ctx.bezierCurveTo(-0.2, -0.7, 0.15, -0.6, 0.32, -0.68);
    ctx.bezierCurveTo(0.42, -0.78, 0.46, -0.98, 0.5, -1.12);
    ctx.lineTo(0.62, -1.17);
    ctx.lineTo(0.82, -1.03);
    ctx.lineTo(0.78, -0.98);
    ctx.lineTo(0.64, -1);
    ctx.bezierCurveTo(0.62, -0.8, 0.58, -0.6, 0.44, -0.46);
    ctx.bezierCurveTo(0.2, -0.3, -0.2, -0.36, -0.42, -0.32);
    ctx.bezierCurveTo(-0.62, -0.34, -0.62, -0.52, -0.5, -0.58);
    ctx.fill();
    const line = (width: number, points: readonly (readonly [number, number])[]) => {
      ctx.lineWidth = width;
      ctx.beginPath();
      for (const [px, py] of points) ctx.lineTo(px, py);
      ctx.stroke();
    };
    for (const [from, knee, foot] of [
      [-0.48, -0.56, -0.5],
      [-0.36, -0.36, -0.32],
      [0.28, 0.24, 0.28],
      [0.4, 0.5, 0.44],
    ] as const) {
      line(0.055, [
        [from, -0.42],
        [knee, -0.2],
        [foot, 0],
      ]);
    }
    line(0.05, [
      [-0.55, -0.54],
      [-0.66, -0.42],
    ]);
    line(0.06, [
      [0.52, -1.12],
      [0.42, -1.2],
    ]);
    ctx.lineWidth = 0.035;
    for (const lean of [0, 0.07]) {
      ctx.beginPath();
      ctx.moveTo(0.57 + lean, -1.15);
      ctx.bezierCurveTo(0.5 + lean, -1.3, 0.64 + lean, -1.42, 0.5 + lean, -1.58);
      ctx.stroke();
    }
    disc(ctx, 0.66, -1.08, 0.022, '#ffffff');
  });
}

export function boteh(ctx: Context): void {
  ctx.beginPath();
  ctx.moveTo(0.38, -1);
  ctx.bezierCurveTo(-0.15, -1, -0.56, -0.45, -0.56, 0.05);
  ctx.bezierCurveTo(-0.56, 0.4, -0.3, 0.62, 0, 0.62);
  ctx.bezierCurveTo(0.33, 0.62, 0.56, 0.38, 0.56, 0.08);
  ctx.bezierCurveTo(0.56, -0.24, 0.34, -0.34, 0.18, -0.5);
  ctx.bezierCurveTo(0.04, -0.66, 0.1, -0.86, 0.38, -1);
  ctx.closePath();
}

/** A whole pomegranate, with its crown. */
export function pomegranate(
  ctx: Context,
  x: number,
  y: number,
  r: number,
  turn: number,
  colors: string[],
) {
  const [skin, shade, shine] = colors as [string, string, string];
  at(ctx, x, y, turn, () => {
    ctx.fillStyle = shade;
    polygon(ctx, [
      [-r * 0.2, -r * 0.88],
      [-r * 0.34, -r * 1.38],
      [-r * 0.14, -r * 1.16],
      [0, -r * 1.45],
      [r * 0.14, -r * 1.16],
      [r * 0.34, -r * 1.38],
      [r * 0.2, -r * 0.88],
    ]);
    ctx.fill();
    const fill = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.05, 0, 0, r * 1.05);
    fill.addColorStop(0, shine);
    fill.addColorStop(0.35, skin);
    fill.addColorStop(1, shade);
    disc(ctx, 0, 0, r, fill);
  });
}

export function cutPomegranate(
  ctx: Context,
  x: number,
  y: number,
  r: number,
  colors: string[],
): void {
  const [skin, shade, seed, seedLight] = colors as [string, string, string, string];
  const random = randomFrom(Math.round(x + r));
  pomegranate(ctx, x, y, r, 0.12, [skin, shade, skin]);
  disc(ctx, x, y, r * 0.92, '#ffeacb');
  disc(ctx, x, y, r * 0.84, '#f8d3a0');
  for (let part = 0; part < 6; part += 1) {
    const middle = ((part + 0.5) / 6) * TAU;
    for (const [far, count, size] of [
      [0.68, 5, 0.115],
      [0.46, 4, 0.1],
      [0.27, 2, 0.085],
    ] as const) {
      for (let i = 0; i < count; i += 1) {
        const angle = middle + ((i + 0.5) / count - 0.5) * (TAU / 6) * 0.86;
        const [sx, sy] = [x + Math.cos(angle) * r * far, y + Math.sin(angle) * r * far];
        const s = r * size * between(random, 0.92, 1.12);
        at(ctx, sx, sy, angle + Math.PI / 2, () => {
          const fill = ctx.createRadialGradient(-s * 0.3, -s * 0.4, 0, 0, 0, s * 1.3);
          fill.addColorStop(0, seedLight);
          fill.addColorStop(0.5, seed);
          fill.addColorStop(1, shade);
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.ellipse(0, 0, s * 0.82, s * 1.12, 0, 0, TAU);
          ctx.fill();
          ctx.fillStyle = '#ffffffaa';
          ctx.beginPath();
          ctx.ellipse(-s * 0.25, -s * 0.5, s * 0.12, s * 0.24, 0.4, 0, TAU);
          ctx.fill();
        });
      }
    }
  }
}

export function cypress(ctx: Context, x: number, y: number, height: number, color: string): void {
  at(ctx, x, y, 0, () => {
    leaf(ctx, height, height * 0.17, color);
    ctx.fillRect(-height * 0.02, -height * 0.1, height * 0.04, height * 0.16);
  });
}

export function butterfly(
  ctx: Context,
  x: number,
  y: number,
  size: number,
  turn: number,
  colors: Four,
) {
  const [wing, light, spot, body] = colors;
  at(ctx, x, y, turn, () => {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      at(ctx, 2, 4, 2.2, () => leaf(ctx, size * 0.72, size * 0.4, light));
      at(ctx, 2, 0, 0.95, () => leaf(ctx, size, size * 0.52, wing));
      at(ctx, 6, -4, 0.95, () => leaf(ctx, size * 0.7, size * 0.3, light));
      disc(ctx, size * 0.6, -size * 0.44, size * 0.08, spot);
      ctx.strokeStyle = body;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.24);
      ctx.quadraticCurveTo(size * 0.05, -size * 0.5, size * 0.2, -size * 0.58);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.05, size * 0.3, 0, 0, TAU);
    ctx.fill();
  });
}

export function heart(ctx: Context, r: number): void {
  ctx.beginPath();
  ctx.moveTo(0, r * 0.9);
  ctx.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.95, -r * 1.05, 0, -r * 0.42);
  ctx.bezierCurveTo(r * 0.95, -r * 1.05, r * 1.5, -r * 0.1, 0, r * 0.9);
  ctx.closePath();
}

/** The disc without another disc, so what lies behind stays visible. */
export function crescent(
  ctx: Context,
  x: number,
  y: number,
  r: number,
  turn: number,
  color: string,
) {
  at(ctx, x, y, turn, () => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0.35, Math.PI + 1.25);
    ctx.arc(r * 0.33, -r * 0.3, r * 0.86, Math.PI + 1, 0.62, true);
    ctx.fill();
  });
}

/** A lamp of brass and glass. It hangs from the origin. */
export function lantern(ctx: Context, size: number, [gold, light, dark, warm]: Four): void {
  ctx.save();
  ctx.scale(size, size);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 0.05;
  ctx.beginPath();
  ctx.arc(0, 0.09, 0.09, 0, TAU);
  ctx.stroke();
  const metal = ctx.createLinearGradient(-0.5, 0, 0.5, 0);
  [dark, gold, light, gold, dark].forEach((color, i) => metal.addColorStop(i / 4, color));
  ctx.fillStyle = metal;
  ctx.beginPath();
  ctx.moveTo(-0.07, 0.18);
  ctx.bezierCurveTo(-0.1, 0.36, -0.42, 0.36, -0.46, 0.62);
  ctx.lineTo(0.46, 0.62);
  ctx.bezierCurveTo(0.42, 0.36, 0.1, 0.36, 0.07, 0.18);
  ctx.fill();
  ctx.fillRect(-0.52, 0.6, 1.04, 0.07);
  // The glass, narrow at the bottom
  const glass = ctx.createRadialGradient(0, 1.08, 0.04, 0, 1.08, 0.62);
  glass.addColorStop(0, '#ffffff');
  glass.addColorStop(0.25, light);
  glass.addColorStop(1, warm);
  ctx.fillStyle = glass;
  polygon(ctx, [
    [-0.46, 0.67],
    [0.46, 0.67],
    [0.33, 1.5],
    [-0.33, 1.5],
  ]);
  ctx.fill();
  ctx.strokeStyle = metal;
  ctx.lineWidth = 0.035;
  ctx.stroke();
  for (const [from, to] of [
    [-0.16, -0.115],
    [0.16, 0.115],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(from, 0.67);
    ctx.lineTo(to, 1.5);
    ctx.stroke();
  }
  star8(ctx, 0, 1.06, 0.145);
  ctx.stroke();
  for (const side of [-1, 1]) {
    star8(ctx, side * 0.285, 1.06, 0.1);
    ctx.stroke();
  }
  ctx.fillStyle = metal;
  ctx.fillRect(-0.4, 1.49, 0.8, 0.07);
  ctx.beginPath();
  ctx.moveTo(-0.33, 1.56);
  ctx.quadraticCurveTo(0, 1.86, 0.33, 1.56);
  ctx.fill();
  disc(ctx, 0, 1.78, 0.055, gold);
  for (let i = -2; i <= 2; i += 1) {
    ctx.lineWidth = 0.018;
    ctx.strokeStyle = gold;
    ctx.beginPath();
    ctx.moveTo(0, 1.8);
    ctx.lineTo(i * 0.035, 2.06);
    ctx.stroke();
  }
  ctx.restore();
}

/** The head of a sunflower, seen from the front. */
export function sunflower(ctx: Context, r: number, [petal, light, heart, pale]: Four): void {
  for (const [size, color, count, shift] of [
    [1.02, petal, 22, 0],
    [0.92, light, 22, 0.5],
  ] as const) {
    for (let i = 0; i < count; i += 1) {
      at(ctx, 0, 0, ((i + shift) / count) * TAU, () => leaf(ctx, r * size, r * 0.17, color));
    }
  }
  disc(ctx, 0, 0, r * 0.47, heart);
  // Seeds stand in spirals, as in a real one.
  for (let i = 4; i < 190; i += 1) {
    const angle = i * 2.39996;
    const far = r * 0.45 * Math.sqrt(i / 190);
    disc(
      ctx,
      Math.cos(angle) * far,
      Math.sin(angle) * far,
      r * 0.0145,
      i < 60 ? pale : i % 3 === 0 ? petal : '#a8662c',
    );
  }
}
