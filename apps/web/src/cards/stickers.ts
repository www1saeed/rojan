import { at, disc, flower, leaf, palmette, rose, sparkle, star8, TAU, type Context } from './draw';
import {
  boteh,
  butterfly,
  crescent,
  cutPomegranate,
  cypress,
  gazelle,
  heart,
  lantern,
  nightingale,
  pomegranate,
  sunflower,
} from './figures';

/** A figure that can stand anywhere on a card. It is drawn around the origin. */
interface Sticker {
  readonly width: number;
  readonly height: number;
  paint(ctx: Context): void;
}
/** Moves a drawing, so that its middle is at the origin. */
const from = (x: number, y: number, draw: (ctx: Context) => void) => (ctx: Context) =>
  at(ctx, x, y, 0, () => draw(ctx));

function tulip(ctx: Context): void {
  ctx.strokeStyle = '#4c8a55';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(8, 90, 0, 190);
  ctx.stroke();
  for (const [side, color] of [
    [-1, '#4c8a55'],
    [1, '#6fae6c'],
  ] as const) {
    at(ctx, 0, 190, side * 0.42, () => leaf(ctx, 165, 40, color));
  }
  for (const [angle, width, shade] of [
    [-0.42, 56, '#00000022'],
    [0.42, 56, '#00000022'],
    [-0.2, 60, '#ffffff14'],
    [0.2, 60, '#ffffff14'],
    [0, 66, '#ffffff33'],
  ] as const) {
    at(ctx, 0, 12, angle, () => {
      leaf(ctx, 150, width, '#e0425e');
      leaf(ctx, 150, width, shade);
    });
  }
}

function balloon(ctx: Context): void {
  ctx.strokeStyle = '#8a94a6';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 118);
  ctx.bezierCurveTo(26, 165, -26, 200, 4, 255);
  ctx.stroke();
  ctx.fillStyle = '#e8505b';
  ctx.beginPath();
  ctx.moveTo(-12, 130);
  ctx.lineTo(12, 130);
  ctx.lineTo(0, 112);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 120);
  ctx.bezierCurveTo(-60, 95, -100, 40, -100, -8);
  ctx.bezierCurveTo(-100, -70, -55, -108, 0, -108);
  ctx.bezierCurveTo(55, -108, 100, -70, 100, -8);
  ctx.bezierCurveTo(100, 40, 60, 95, 0, 120);
  ctx.fill();
  const shade = ctx.createRadialGradient(-35, -45, 10, 0, 0, 130);
  shade.addColorStop(0, '#ffffff88');
  shade.addColorStop(0.45, '#ffffff00');
  shade.addColorStop(1, '#00000038');
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.fillStyle = '#ffffff99';
  ctx.beginPath();
  ctx.ellipse(-45, -50, 11, 24, 0.55, 0, TAU);
  ctx.fill();
}

function gift(ctx: Context): void {
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();
  };
  box(-90, -30, 180, 130, '#2a8f86');
  box(-90, -30, 180, 16, '#00000026');
  box(-102, -66, 204, 42, '#35aa9f');
  box(-17, -66, 34, 166, '#f5c451');
  for (const side of [-1, 1]) {
    at(ctx, 0, -64, side * 0.95, () => {
      leaf(ctx, 92, 46, '#f5c451');
      leaf(ctx, 66, 24, '#c98f1d');
    });
  }
  disc(ctx, 0, -68, 15, '#ffd97a');
}

function cake(ctx: Context): void {
  const tier = (y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-w / 2, y, w, h, 12);
    ctx.fill();
    // The icing runs down at the sides.
    ctx.fillStyle = '#fff6ee';
    ctx.beginPath();
    ctx.roundRect(-w / 2, y, w, 22, 11);
    ctx.fill();
    const drops = Math.round(w / 34);
    for (let i = 0; i < drops; i += 1) {
      const x = -w / 2 + ((i + 0.5) * w) / drops;
      ctx.beginPath();
      ctx.roundRect(x - 9, y + 8, 18, 22 + (i % 3) * 9, 9);
      ctx.fill();
    }
  };
  ctx.fillStyle = '#cfd6df';
  ctx.beginPath();
  ctx.ellipse(0, 104, 134, 13, 0, 0, TAU);
  ctx.fill();
  tier(16, 220, 88, '#e58aa2');
  tier(-56, 150, 76, '#f3b0bf');
  for (const [x, color] of [
    [-45, '#5bb5c9'],
    [0, '#f5c451'],
    [45, '#8f7bd8'],
  ] as const) {
    ctx.fillStyle = color;
    ctx.fillRect(x - 5, -104, 10, 50);
    at(ctx, x, -104, 0, () => {
      leaf(ctx, 34, 13, '#ff9d3c');
      leaf(ctx, 20, 7, '#fff1b0');
    });
  }
}

function candle(ctx: Context): void {
  const wax = ctx.createLinearGradient(-34, 0, 34, 0);
  wax.addColorStop(0, '#fff7e6');
  wax.addColorStop(1, '#efd9b4');
  ctx.fillStyle = wax;
  ctx.beginPath();
  ctx.roundRect(-34, -40, 68, 170, [14, 14, 5, 5]);
  ctx.fill();
  ctx.strokeStyle = '#4a3a30';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, -38);
  ctx.lineTo(0, -58);
  ctx.stroke();
  at(ctx, 0, -44, 0, () => {
    leaf(ctx, 86, 32, '#ff9d3c');
    leaf(ctx, 54, 18, '#fff1b0');
  });
}

export const STICKERS = {
  rose: {
    width: 230,
    height: 230,
    paint(ctx) {
      for (const angle of [0.6, 2.4, 4.3])
        at(ctx, 0, 0, angle, () => leaf(ctx, 112, 44, '#4c7a4a'));
      rose(ctx, [0, 0, 86], ['#a3213b', '#e2596f', '#f9b9bb'], 0.3);
    },
  },
  tulip: { width: 170, height: 330, paint: from(0, -26, tulip) },
  sunflower: {
    width: 210,
    height: 210,
    paint: (ctx) => sunflower(ctx, 100, ['#f0a020', '#ffc93c', '#54301c', '#8fb35a']),
  },
  flower: {
    width: 210,
    height: 210,
    paint: (ctx) =>
      flower(ctx, [0, 0, 104], { outer: '#7c6fd6', inner: '#c4bdf7', heart: '#ffcf5c' }, 9),
  },
  butterfly: {
    width: 190,
    height: 170,
    paint: from(0, 5, (ctx) =>
      butterfly(ctx, 0, 0, 110, 0, ['#e8843c', '#ffd08a', '#4a2a1a', '#3a2418']),
    ),
  },
  nightingale: {
    width: 390,
    height: 250,
    paint: from(38, 0, (ctx) => nightingale(ctx, ['#7d5a3c', '#f2d8a7', '#3d6d7a', '#d99a4e'])),
  },
  gazelle: {
    width: 170,
    height: 180,
    paint: from(-8, 86, (ctx) => gazelle(ctx, 0, 0, 108, 1, '#b87333')),
  },
  cypress: {
    width: 90,
    height: 240,
    paint: from(0, 111, (ctx) => cypress(ctx, 0, 0, 230, '#2e6b4f')),
  },
  boteh: {
    width: 170,
    height: 230,
    paint: from(0, 24, (ctx) => {
      for (const [size, color] of [
        [138, '#e2b64f'],
        [128, '#a3182f'],
        [104, '#fbe9c9'],
        [94, '#1c6b62'],
      ] as const) {
        ctx.save();
        ctx.translate(0, (138 - size) * 0.1);
        ctx.scale(size, size);
        boteh(ctx);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.restore();
      }
      flower(ctx, [0, 10, 44], { outer: '#fbe9c9', inner: '#e2b64f', heart: '#a3182f' }, 8);
    }),
  },
  palmette: {
    width: 230,
    height: 190,
    paint: from(0, 60, (ctx) => palmette(ctx, 140, ['#1d4f8f', '#e2b64f', '#fff6e0'])),
  },
  shamse: {
    width: 220,
    height: 220,
    paint(ctx) {
      for (const [r, color, turn] of [
        [108, '#e2b64f', 0],
        [98, '#12707a', 0],
        [70, '#fbf3e0', TAU / 16],
        [60, '#1d4f8f', TAU / 16],
      ] as const) {
        star8(ctx, 0, 0, r, turn);
        ctx.fillStyle = color;
        ctx.fill();
      }
      flower(ctx, [0, 0, 42], { outer: '#fbf3e0', inner: '#e2b64f', heart: '#a3182f' }, 8);
    },
  },
  pomegranate: {
    width: 210,
    height: 250,
    paint: from(0, 22, (ctx) => pomegranate(ctx, 0, 0, 100, 0, ['#d42a3f', '#7d0d22', '#ff8d7a'])),
  },
  halved: {
    width: 210,
    height: 250,
    paint: from(0, 22, (ctx) =>
      cutPomegranate(ctx, 0, 0, 100, ['#d42a3f', '#7d0d22', '#c9102f', '#ff9aa2']),
    ),
  },
  lantern: {
    width: 170,
    height: 330,
    paint: from(0, -163, (ctx) => lantern(ctx, 158, ['#e0ab45', '#fff0b8', '#9a6d24', '#ff8d5c'])),
  },
  moon: {
    width: 200,
    height: 200,
    paint: from(4, -2, (ctx) => crescent(ctx, 0, 0, 98, -0.2, '#f2c14e')),
  },
  star: { width: 200, height: 200, paint: (ctx) => sparkle(ctx, 0, 0, 98, '#f2c14e') },
  heart: {
    width: 200,
    height: 180,
    paint: from(0, -12, (ctx) => {
      heart(ctx, 94);
      ctx.fillStyle = '#d8324f';
      ctx.fill();
      ctx.fillStyle = '#ffffff55';
      ctx.beginPath();
      ctx.ellipse(-46, -34, 12, 24, 0.7, 0, TAU);
      ctx.fill();
    }),
  },
  balloon: { width: 204, height: 368, paint: from(0, -73, balloon) },
  gift: { width: 208, height: 240, paint: from(0, 18, gift) },
  cake: { width: 270, height: 260, paint: from(0, 12, cake) },
  candle: { width: 80, height: 264, paint: from(0, 0, candle) },
} satisfies Record<string, Sticker>;
export type StickerId = keyof typeof STICKERS;
export const STICKER_IDS = Object.keys(STICKERS) as StickerId[];
export const stickerOf = (id: StickerId): Sticker => STICKERS[id];
