import { at, disc, flower, leaf, lobes, palmette, TAU, type Context } from '../draw';
import { heart } from '../figures';

interface Frame {
  /** Height divided by width. Without it, the frame has the shape of the photo. */
  readonly aspect?: number;
  /** Draws around the origin. "photo" fills the current path with a photo of this size. */
  paint(ctx: Context, w: number, h: number, photo: FillPhoto): void;
}
type FillPhoto = (width: number, height: number, x?: number, y?: number) => void;

const GOLD = '#d9a93f';
const CREAM = '#fff6e0';
const RED = '#a3182f';
const BLUE = '#1d4f8f';

const fill = (ctx: Context, color: string) => {
  ctx.fillStyle = color;
  ctx.fill();
};
/** The pointed arch of Persian gates. */
function arch(ctx: Context, w: number, h: number): void {
  const [x, top, foot] = [w / 2, -h / 2, h / 2];
  const shoulder = top + w * 0.5;
  ctx.beginPath();
  ctx.moveTo(-x, foot);
  ctx.lineTo(-x, shoulder);
  ctx.bezierCurveTo(-x, top + w * 0.22, -x * 0.5, top + w * 0.13, 0, top);
  ctx.bezierCurveTo(x * 0.5, top + w * 0.13, x, top + w * 0.22, x, shoulder);
  ctx.lineTo(x, foot);
  ctx.closePath();
}

export const FRAMES = {
  plain: {
    paint(ctx, w, h, photo) {
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, Math.min(w, h) * 0.04);
      photo(w, h);
    },
  },
  circle: {
    aspect: 1,
    paint(ctx, w, _h, photo) {
      disc(ctx, 0, 0, w / 2, GOLD);
      disc(ctx, 0, 0, w * 0.485, CREAM);
      disc(ctx, 0, 0, w * 0.465, GOLD);
      ctx.beginPath();
      ctx.arc(0, 0, w * 0.457, 0, TAU);
      photo(w * 0.914, w * 0.914);
    },
  },
  arch: {
    aspect: 1.35,
    paint(ctx, w, h, photo) {
      for (const [less, color] of [
        [0, GOLD],
        [0.016, '#0f5f66'],
        [0.06, GOLD],
        [0.072, CREAM],
      ] as const) {
        arch(ctx, w * (1 - 2 * less), h - 2 * less * w);
        fill(ctx, color);
      }
      // Dots along the band
      for (let i = 0; i <= 22; i += 1) {
        const y = -h / 2 + w * 0.52 + (i / 22) * (h - w * 0.56);
        for (const side of [-1, 1]) disc(ctx, side * w * 0.462, y, w * 0.009, CREAM);
      }
      arch(ctx, w * 0.83, h - w * 0.17);
      photo(w * 0.83, h - w * 0.17);
    },
  },
  medallion: {
    aspect: 1.15,
    paint(ctx, w, h, photo) {
      const plate = (size: number, color: string) => {
        lobes(ctx, [0, 0, (w / 2) * size, (h / 2) * size], 12, 0.07);
        fill(ctx, color);
      };
      plate(1, GOLD);
      plate(0.98, RED);
      for (let i = 0; i < 24; i += 1) {
        const angle = ((i + 0.5) / 24) * TAU;
        const [x, y] = [Math.cos(angle) * w * 0.425, Math.sin(angle) * h * 0.425];
        if (i % 2 === 0) disc(ctx, x, y, w * 0.012, GOLD);
        else flower(ctx, [x, y, w * 0.036], { outer: CREAM, inner: GOLD, heart: BLUE }, 6);
      }
      plate(0.78, GOLD);
      plate(0.76, CREAM);
      lobes(ctx, [0, 0, w * 0.37, h * 0.37], 12, 0.07);
      photo(w * 0.74, h * 0.74);
    },
  },
  illumination: {
    aspect: 1,
    paint(ctx, w, _h, photo) {
      for (let i = 0; i < 16; i += 1) {
        at(ctx, 0, 0, (i / 16) * TAU, () => {
          ctx.translate(0, -w * 0.36);
          if (i % 2 === 0) palmette(ctx, w * 0.13, [BLUE, GOLD, CREAM]);
          else {
            leaf(ctx, w * 0.11, w * 0.05, GOLD);
            disc(ctx, 0, -w * 0.128, w * 0.009, BLUE);
          }
        });
      }
      disc(ctx, 0, 0, w * 0.39, GOLD);
      disc(ctx, 0, 0, w * 0.38, BLUE);
      for (let i = 0; i < 40; i += 1) {
        const angle = (i / 40) * TAU;
        disc(ctx, Math.cos(angle) * w * 0.365, Math.sin(angle) * w * 0.365, w * 0.006, CREAM);
      }
      disc(ctx, 0, 0, w * 0.35, GOLD);
      ctx.beginPath();
      ctx.arc(0, 0, w * 0.34, 0, TAU);
      photo(w * 0.68, w * 0.68);
    },
  },
  heart: {
    aspect: 0.88,
    paint(ctx, w, h, photo) {
      const shape = (r: number) => at(ctx, 0, -r * 0.09, 0, () => heart(ctx, r));
      shape(w * 0.555);
      fill(ctx, '#ffffff');
      shape(w * 0.51);
      photo(w * 0.94, h * 0.94);
    },
  },
  polaroid: {
    aspect: 1.18,
    paint(ctx, w, h, photo) {
      ctx.save();
      ctx.shadowColor = '#00000059';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 8;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, w * 0.012);
      fill(ctx, '#fffdf8');
      ctx.restore();
      const side = w * 0.88;
      const y = -h / 2 + w * 0.06 + side / 2;
      ctx.beginPath();
      ctx.rect(-side / 2, y - side / 2, side, side);
      photo(side, side, 0, y);
    },
  },
} satisfies Record<string, Frame>;
export type FrameId = keyof typeof FRAMES;
export const FRAME_IDS = Object.keys(FRAMES) as FrameId[];
export const frameOf = (id: FrameId): Frame => FRAMES[id];
