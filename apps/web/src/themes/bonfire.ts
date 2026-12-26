import {
  at,
  between,
  disc,
  glow,
  HEIGHT,
  randomFrom,
  sky,
  TAU,
  WIDTH,
  type Context,
} from '../cards/draw';

/** One tongue of fire, with its foot at the origin. */
function flame(ctx: Context, width: number, height: number, bend: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-width / 2, 0);
  ctx.bezierCurveTo(
    -width * 0.8,
    -height * 0.45,
    bend - width * 0.1,
    -height * 0.55,
    bend,
    -height,
  );
  ctx.bezierCurveTo(bend + width * 0.2, -height * 0.6, width * 0.85, -height * 0.4, width / 2, 0);
  ctx.quadraticCurveTo(0, height * 0.12, -width / 2, 0);
  ctx.fill();
}

/** The fires of Chaharshanbe Suri and Sadeh. */
export function paintBonfire(ctx: Context): void {
  const random = randomFrom(29);
  sky(ctx, ['#0d0a24', '#2a1030', '#6a200f']);
  const middle = WIDTH / 2;
  const foot = 1210;
  glow(ctx, middle, foot - 230, 620, '#ff8a2a', 0.6);
  ctx.fillStyle = '#1a0a0c';
  ctx.beginPath();
  ctx.ellipse(middle, HEIGHT + 60, WIDTH * 0.85, 215, 0, 0, TAU);
  ctx.fill();
  // The colors go from the outside to the heart of the fire.
  for (const [size, color] of [
    [1, '#d8391a'],
    [0.76, '#f47a1f'],
    [0.52, '#ffb735'],
    [0.28, '#fff0a8'],
  ] as const) {
    for (const [x, width, height, bend] of [
      [-165, 190, 330, -40],
      [165, 190, 350, 45],
      [-75, 230, 490, 25],
      [80, 230, 440, -20],
      [0, 260, 580, 10],
    ] as const) {
      at(ctx, middle + x * (0.6 + size * 0.4), foot, 0, () =>
        flame(ctx, width * size, height * size, bend * size, color),
      );
    }
  }
  for (const [angle, color] of [
    [0.24, '#5b3018'],
    [-0.24, '#74401f'],
    [0.05, '#4a2512'],
  ] as const) {
    at(ctx, middle, foot + 12, angle, () => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(-270, -27, 540, 54, 27);
      ctx.fill();
      disc(ctx, 246, 0, 20, '#c98a4e');
    });
  }
  for (let i = 0; i < 70; i++) {
    const height = between(random, 60, 640);
    const x = middle + between(random, -1, 1) * (140 + height * 0.7);
    disc(ctx, x, foot - 200 - height, between(random, 2, 7), i % 3 ? '#ffb347' : '#ffe39a');
  }
}
