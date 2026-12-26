/** Flowers and landscapes. */
import {
  at,
  between,
  disc,
  flower,
  glow,
  gull,
  HEIGHT,
  hills,
  leaf,
  pick,
  polygon,
  randomFrom,
  rose,
  sky,
  TAU,
  WIDTH,
  type Context,
} from './draw';
import { MIDDLE, type Motif } from './motif';

type Four = [string, string, string, string];
type Five = [string, string, string, string, string];

const mix = (ctx: Context, from: number, to: number, colors: readonly string[]) => {
  const fill = ctx.createLinearGradient(0, from, 0, to);
  colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
  return fill;
};

function stem(
  ctx: Context,
  [x, y, tx, ty]: readonly [number, number, number, number],
  width: number,
  color: string,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x, (y + ty) / 2, tx, ty);
  ctx.stroke();
}

function veinedLeaf(ctx: Context, length: number, width: number, fill: string, vein: string) {
  leaf(ctx, length, width, fill);
  ctx.strokeStyle = vein;
  ctx.lineWidth = Math.max(1.5, width * 0.05);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -length * 0.88);
  for (let i = 1; i < 5; i += 1) {
    const y = -length * (0.12 + i * 0.15);
    for (const side of [-1, 1]) {
      ctx.moveTo(0, y);
      ctx.lineTo(side * width * 0.42, y - length * 0.11);
    }
  }
  ctx.stroke();
}

export const roses: Motif = {
  styles: ['flowers'],
  fits: ['mother', 'valentine', 'anniversary', 'wedding', 'birthday', 'thanks', 'recovery'],
  text: { x: MIDDLE, y: 110, w: 860, h: 570 },
  palettes: [
    {
      paper: ['#fff7f3', '#fde3df'],
      parts: ['#9d1f3f', '#d9486a', '#f7a8b8', '#3f6f4c', '#7ba27a'],
      ink: '#4a2230',
      accent: '#a81f47',
    },
    {
      paper: ['#1b1420', '#3a1a2c'],
      parts: ['#7d0f26', '#c4233f', '#f0707c', '#2f5a41', '#5c8a62'],
      ink: '#fdeef0',
      accent: '#ff9fae',
    },
    {
      paper: ['#fffbee', '#fbeec8'],
      parts: ['#c98a1e', '#f3c04e', '#fff0b8', '#4d7446', '#8bab72'],
      ink: '#40331c',
      accent: '#99610a',
    },
  ],
  paint(ctx, { paper, parts }) {
    const [dark, color, light, green, pale] = parts as Five;
    const random = randomFrom(3);
    sky(ctx, paper);
    glow(ctx, MIDDLE, 1100, 640, light, 0.35);
    for (let i = 0; i < 34; i += 1) {
      const angle = between(random, -1.75, 1.75);
      const far = between(random, 180, 330);
      at(
        ctx,
        MIDDLE + Math.sin(angle) * far * 1.55,
        1140 - Math.cos(angle) * far * 0.8,
        angle,
        () =>
          veinedLeaf(
            ctx,
            between(random, 130, 190),
            62,
            i % 3 === 0 ? pale : green,
            `${paper[0]}55`,
          ),
      );
    }
    const main = [dark, color, light] as const;
    const soft = [color, light, '#ffffff'] as const;
    for (const [x, y, r, kind, turn] of [
      [190, 1010, 108, 0, 0.3],
      [905, 1000, 112, 0, 0.9],
      [370, 905, 96, 1, 0.5],
      [715, 890, 100, 1, 1.2],
      [545, 880, 82, 0, 0.2],
      [70, 1180, 130, 1, 0.8],
      [1010, 1190, 132, 1, 0.1],
      [330, 1130, 158, 0, 0.6],
      [745, 1135, 162, 0, 0.2],
      [540, 1060, 122, 1, 0.9],
      [540, 1280, 150, 0, 0.4],
      [190, 1320, 110, 0, 0.7],
      [890, 1330, 116, 0, 0.5],
    ] as const) {
      rose(ctx, [x, y, r], kind === 0 ? main : soft, turn);
    }
    for (let i = 0; i < 26; i += 1) {
      const angle = between(random, -1.5, 1.5);
      const [x, y] = [MIDDLE + Math.sin(angle) * 500, 1120 - Math.cos(angle) * 300];
      for (let k = 0; k < 4; k += 1) {
        disc(ctx, x + between(random, -26, 26), y + between(random, -26, 26), 5, light);
      }
    }
    for (const [x, y, angle] of [
      [130, 720, 0.7],
      [930, 760, -0.9],
      [815, 640, 1.9],
      [265, 790, 2.4],
    ] as const) {
      at(ctx, x, y, angle, () => leaf(ctx, 44, 24, color));
    }
  },
};

export const tulips: Motif = {
  styles: ['flowers', 'nature'],
  fits: ['mother', 'nowruz', 'easter', 'thanks', 'recovery', 'birthday'],
  text: { x: MIDDLE, y: 110, w: 860, h: 520 },
  palettes: [
    {
      paper: ['#d9eefb', '#fdf4e6', '#ffe0d2'],
      parts: ['#d62f3f', '#f3a1b0', '#f4b52e', '#3d7a48', '#7db36b'],
      ink: '#24384a',
      accent: '#b92338',
    },
    {
      paper: ['#f1e8ff', '#fbeef7', '#ffe3ea'],
      parts: ['#7a48b8', '#d78be0', '#ffd0dd', '#4a7a5c', '#8fbf8a'],
      ink: '#37274f',
      accent: '#7434ad',
    },
    {
      paper: ['#14293f', '#28506a', '#4d7f8d'],
      parts: ['#ff6557', '#ffc6a8', '#ffd45e', '#2f6d4e', '#74b57f'],
      ink: '#ffffff',
      accent: '#ffdf8e',
    },
  ],
  paint(ctx, { paper, parts }) {
    const [red, pink, yellow, green, pale] = parts as Five;
    const random = randomFrom(19);
    sky(ctx, paper);
    glow(ctx, 850, 690, 420, yellow, 0.4);
    hills(ctx, 850, { height: 26, length: 260 }, `${pale}aa`);
    // Rows that come together far away
    for (let row = 0; row < 7; row += 1) {
      const y = 880 + row * row * 6 + row * 9;
      ctx.fillStyle = [red, yellow, pink, red, pink, yellow, red][row]!;
      ctx.globalAlpha = 0.85;
      for (let x = -10; x < WIDTH + 20; x += 9 + row * 3) {
        ctx.beginPath();
        ctx.ellipse(x, y + Math.sin(x / 80) * 3, 4 + row * 1.6, 6 + row * 2, 0, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = green;
      ctx.fillRect(0, y + 8 + row * 2, WIDTH, HEIGHT);
    }
    const tulip = (x: number, y: number, size: number, color: string, lean: number) => {
      stem(ctx, [x, HEIGHT + 60, x + lean, y], size * 0.1, pale);
      for (const side of [-1, 1]) {
        at(ctx, x, HEIGHT + 60, side * 0.24, () =>
          veinedLeaf(
            ctx,
            (HEIGHT + 60 - y) * 0.86,
            size * 0.34,
            side < 0 ? green : pale,
            '#ffffff33',
          ),
        );
      }
      at(ctx, x + lean, y + size * 0.12, lean / 260, () => {
        for (const [angle, w, shade] of [
          [-0.2, 0.5, '#00000030'],
          [0.2, 0.5, '#00000030'],
          [-0.42, 0.42, '#ffffff10'],
          [0.42, 0.42, '#ffffff10'],
          [0, 0.56, '#ffffff2c'],
        ] as const) {
          at(ctx, 0, 0, angle, () => {
            leaf(ctx, size * 1.32, size * w, color);
            leaf(ctx, size * 1.32, size * w, shade);
            ctx.strokeStyle = '#ffffff40';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.lineTo(0, -size * 0.25);
            ctx.lineTo(0, -size * 1.1);
            ctx.stroke();
          });
        }
      });
    };
    for (let i = 0; i < 9; i += 1) {
      tulip(60 + i * 122, between(random, 1010, 1070), 74, pick(random, [pink, yellow, red]), 0);
    }
    for (const [x, y, size, color, lean] of [
      [120, 960, 122, red, -26],
      [335, 1030, 116, yellow, 14],
      [560, 930, 132, red, -10],
      [775, 1040, 118, pink, 18],
      [975, 950, 126, red, 20],
    ] as const) {
      tulip(x, y, size, color, lean);
    }
  },
};

export const sunflowers: Motif = {
  styles: ['flowers', 'nature'],
  fits: ['recovery', 'thanks', 'birthday', 'graduation', 'mother', 'mehregan'],
  text: { x: MIDDLE, y: 100, w: 860, h: 560 },
  palettes: [
    {
      paper: ['#8ecdf0', '#d9f0f7', '#fff4cf'],
      parts: ['#f7b51d', '#ffd95a', '#6b3e1e', '#3f7d3c', '#7bb350'],
      ink: '#1f3348',
      accent: '#8a4708',
    },
    {
      paper: ['#fff3d6', '#ffe2b0', '#ffcf94'],
      parts: ['#e88a14', '#fbc13a', '#532c18', '#5c7a35', '#94a94c'],
      ink: '#432a16',
      accent: '#99400c',
    },
    {
      paper: ['#1d2b4a', '#3b4a73', '#7c6284'],
      parts: ['#f2a81d', '#ffd665', '#3b2316', '#2f6440', '#5f9a5c'],
      ink: '#ffffff',
      accent: '#ffdc7d',
    },
  ],
  paint(ctx, { paper, parts }) {
    const [petal, light, heart, green, pale] = parts as Five;
    sky(ctx, paper);
    glow(ctx, 540, 720, 520, light, 0.45);
    hills(ctx, 1010, { height: 24, length: 230 }, pale);
    for (let x = 10; x < WIDTH; x += 34) {
      const y = 1000 + Math.sin(x / 60) * 16;
      flower(ctx, [x, y, 17], { outer: petal, inner: light, heart }, 9);
    }
    hills(ctx, 1065, { height: 14, length: 160, shift: 2 }, green);
    const sunflower = (x: number, y: number, r: number, turn: number) => {
      stem(ctx, [x + turn * 60, HEIGHT + 40, x, y], r * 0.13, green);
      for (const [side, dy] of [
        [-1, 1.7],
        [1, 2.1],
      ] as const) {
        at(ctx, x + turn * 20, y + r * dy, side * 1.15, () =>
          veinedLeaf(ctx, r * 1.25, r * 0.62, side < 0 ? pale : green, '#ffffff44'),
        );
      }
      at(ctx, x, y, turn, () => {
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
      });
    };
    sunflower(170, 900, 150, -0.2);
    sunflower(930, 880, 158, 0.3);
    sunflower(555, 1010, 232, 0.1);
  },
};

export const blossom: Motif = {
  styles: ['flowers', 'nature'],
  fits: ['nowruz', 'wedding', 'easter', 'mother', 'baby', 'recovery', 'anniversary'],
  text: { x: MIDDLE, y: 640, w: 820, h: 600 },
  palettes: [
    {
      paper: ['#cfeaf5', '#eef7f6', '#fff6f3'],
      parts: ['#f8b4c6', '#ffe6ec', '#d2446c', '#5a4038', '#86b06f'],
      ink: '#33404d',
      accent: '#b72f5c',
    },
    {
      paper: ['#fff4e8', '#ffe8e4', '#fbd9e0'],
      parts: ['#ffffff', '#fff3f5', '#e0637f', '#6a4636', '#93ad69'],
      ink: '#4b2d38',
      accent: '#a92c55',
    },
    {
      paper: ['#0f1f3d', '#24345f', '#4b4579'],
      parts: ['#f5a9c4', '#ffe3ee', '#ffcf6b', '#20151d', '#5f8f74'],
      ink: '#ffffff',
      accent: '#ffc4d8',
    },
  ],
  paint(ctx, { paper, parts }) {
    const [petal, light, heart, bark, green] = parts as Five;
    const random = randomFrom(27);
    sky(ctx, paper);
    glow(ctx, 260, 210, 380, light, 0.7);
    ctx.strokeStyle = bark;
    ctx.lineCap = 'round';
    const places: [number, number][] = [];
    const branch = (points: readonly number[], width: number) => {
      const [x0, y0, x1, y1, x2, y2] = points as [number, number, number, number, number, number];
      let [px, py] = [x0, y0];
      for (let i = 1; i <= 24; i += 1) {
        const t = i / 24;
        const x = (1 - t) ** 2 * x0 + 2 * t * (1 - t) * x1 + t * t * x2;
        const y = (1 - t) ** 2 * y0 + 2 * t * (1 - t) * y1 + t * t * y2;
        ctx.lineWidth = width * (1 - t * 0.78);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(x, y);
        ctx.stroke();
        [px, py] = [x, y];
        if (t > 0.25 && i % 2 === 0) places.push([x, y]);
      }
    };
    branch([1110, 90, 760, 160, 250, 420], 44);
    branch([900, 135, 700, 60, 450, 90], 22);
    branch([700, 220, 640, 330, 470, 480], 18);
    branch([520, 300, 330, 230, 130, 250], 18);
    branch([980, 110, 1000, 280, 890, 500], 22);
    branch([820, 180, 830, 330, 730, 450], 14);
    const bloom = (x: number, y: number, r: number) => {
      at(ctx, x, y, random() * TAU, () => {
        for (let i = 0; i < 5; i += 1) {
          at(ctx, 0, 0, (i / 5) * TAU, () => {
            const fill = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
            fill.addColorStop(0, heart);
            fill.addColorStop(0.3, petal);
            fill.addColorStop(1, light);
            ctx.fillStyle = fill;
            // A petal with a notch, as cherries have it.
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.bezierCurveTo(-r * 0.62, -r * 0.3, -r * 0.55, -r * 1.02, -r * 0.12, -r);
            ctx.lineTo(0, -r * 0.88);
            ctx.lineTo(r * 0.12, -r);
            ctx.bezierCurveTo(r * 0.55, -r * 1.02, r * 0.62, -r * 0.3, 0, 0);
            ctx.fill();
          });
        }
        ctx.strokeStyle = heart;
        ctx.lineWidth = 1.8;
        for (let i = 0; i < 9; i += 1) {
          const angle = (i / 9) * TAU;
          const far = r * between(random, 0.3, 0.48);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(angle) * far, Math.sin(angle) * far);
          ctx.stroke();
          disc(ctx, Math.cos(angle) * far, Math.sin(angle) * far, 2.8, heart);
        }
      });
    };
    for (const [x, y] of places) {
      if (random() < 0.45) at(ctx, x, y, random() * TAU, () => leaf(ctx, 48, 13, green));
    }
    for (const [x, y] of places) {
      const count = random() < 0.5 ? 2 : 1;
      for (let i = 0; i < count; i += 1) {
        bloom(x + between(random, -34, 34), y + between(random, -34, 34), between(random, 28, 46));
      }
      if (random() < 0.35) disc(ctx, x + 30, y + 26, 10, heart);
    }
    for (let i = 0; i < 40; i += 1) {
      const x = random() * WIDTH;
      const side = Math.abs(x - MIDDLE) > 410;
      const y = side ? between(random, 480, 1330) : between(random, 1240, 1340);
      ctx.globalAlpha = between(random, 0.5, 1);
      at(ctx, x, y, random() * TAU, () => leaf(ctx, between(random, 18, 32), 12, petal));
    }
    ctx.globalAlpha = 1;
  },
};

function butterfly(ctx: Context, x: number, y: number, size: number, turn: number, colors: Four) {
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

export const meadow: Motif = {
  styles: ['flowers', 'nature'],
  fits: ['recovery', 'birthday', 'mother', 'easter', 'thanks', 'nowruz'],
  text: { x: MIDDLE, y: 120, w: 840, h: 560 },
  palettes: [
    {
      paper: ['#fdf6e3', '#fff1cf', '#f6e6b0'],
      parts: ['#e2412f', '#ffffff', '#4668c5', '#3e7042', '#86a958'],
      ink: '#2f3b2c',
      accent: '#b5301f',
    },
    {
      paper: ['#d8ecff', '#eaf6f4', '#f3f7d9'],
      parts: ['#f0709b', '#ffffff', '#7a5cc4', '#33745a', '#7fb27a'],
      ink: '#23394a',
      accent: '#a83263',
    },
    {
      paper: ['#2b1f45', '#7a3f63', '#b3564f'],
      parts: ['#ff7d5c', '#ffeccb', '#c8a4ff', '#1b2a30', '#3f5a4c'],
      ink: '#fff7ec',
      accent: '#ffe3a1',
    },
  ],
  paint(ctx, { paper, parts }) {
    const [poppy, daisy, blue, green, pale] = parts as Five;
    const random = randomFrom(44);
    sky(ctx, paper);
    glow(ctx, 760, 760, 480, '#fff3b0', 0.8);
    hills(ctx, 1010, { height: 22, length: 240 }, `${pale}88`);
    for (let i = 0; i < 300; i += 1) {
      const x = random() * WIDTH;
      at(ctx, x, HEIGHT + 10, between(random, -0.22, 0.22), () =>
        leaf(ctx, between(random, 170, 470), 9, i % 2 ? green : pale),
      );
    }
    const drawPoppy = (r: number) => {
      for (const [angle, shade] of [
        [-0.8, '#00000028'],
        [0.8, '#00000028'],
        [0, '#ffffff1c'],
      ] as const) {
        ctx.save();
        ctx.rotate(angle);
        for (const color of [poppy, shade]) {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.ellipse(0, -r * 0.42, r * 0.68, r * 0.62, 0, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }
      disc(ctx, 0, -r * 0.18, r * 0.2, '#2a1a22');
      for (let i = 0; i < 12; i += 1) {
        const angle = (i / 12) * TAU;
        disc(
          ctx,
          Math.cos(angle) * r * 0.31,
          -r * 0.18 + Math.sin(angle) * r * 0.31,
          2.6,
          '#2a1a22',
        );
      }
    };
    const drawDaisy = (r: number) => {
      for (let i = 0; i < 16; i += 1) {
        at(ctx, 0, 0, (i / 16) * TAU, () => leaf(ctx, r, r * 0.17, i % 2 ? daisy : '#f3eef4'));
      }
      disc(ctx, 0, 0, r * 0.27, '#f5b82e');
      disc(ctx, -r * 0.06, -r * 0.06, r * 0.14, '#ffd86b');
    };
    const drawCornflower = (r: number) => {
      for (let i = 0; i < 11; i += 1) {
        at(ctx, 0, 0, (i / 11) * TAU, () => {
          ctx.fillStyle = blue;
          polygon(ctx, [
            [0, 0],
            [-r * 0.24, -r * 0.86],
            [-r * 0.1, -r * 0.76],
            [0, -r],
            [r * 0.1, -r * 0.76],
            [r * 0.24, -r * 0.86],
          ]);
          ctx.fill();
        });
      }
      disc(ctx, 0, 0, r * 0.2, '#2b2f6d');
    };
    const kinds = [drawPoppy, drawDaisy, drawCornflower];
    for (let i = 0; i < 38; i += 1) {
      const depth = i / 38;
      const x = ((i * 397) % 1040) + 20;
      const y = 830 + depth * 340 + between(random, -40, 60);
      const lean = between(random, -24, 24);
      stem(ctx, [x, HEIGHT + 20, x + lean, y], 4 + depth * 3, green);
      at(ctx, x + lean, y, lean / 90, () => kinds[i % 3]!(34 + depth * 38));
    }
    for (let i = 0; i < 90; i += 1) {
      at(ctx, random() * WIDTH, HEIGHT + 10, between(random, -0.3, 0.3), () =>
        leaf(ctx, between(random, 90, 210), 8, i % 2 ? green : pale),
      );
    }
    butterfly(ctx, 215, 765, 66, 0.5, [blue, daisy, poppy, '#33283a']);
    butterfly(ctx, 890, 725, 52, -0.45, [poppy, '#ffd86b', daisy, '#33283a']);
  },
};

export const mountains: Motif = {
  styles: ['nature'],
  fits: ['thanks', 'graduation', 'condolence', 'recovery', 'newyear', 'birthday'],
  text: { x: MIDDLE, y: 90, w: 860, h: 400 },
  palettes: [
    {
      paper: ['#ffd9b8', '#ffc2a8', '#f4a09a'],
      parts: ['#8d6a99', '#5d4a7f', '#38315c', '#fff6ee', '#ffe6a6'],
      ink: '#3a2748',
      accent: '#8a2342',
    },
    {
      paper: ['#aedcf5', '#d3edf7', '#eef8f5'],
      parts: ['#6f9ab5', '#3f7a73', '#235048', '#ffffff', '#fff3c4'],
      ink: '#1e3a4a',
      accent: '#0f5f6d',
    },
    {
      paper: ['#0a1330', '#1d2f5e', '#44588f'],
      parts: ['#35477c', '#1c2b55', '#0c1531', '#dfe8fa', '#fdf3cf'],
      ink: '#ffffff',
      accent: '#ffe7a3',
    },
  ],
  paint(ctx, { paper, parts }) {
    const [far, near, front, snow, sun] = parts as Five;
    const random = randomFrom(6);
    sky(ctx, paper);
    glow(ctx, 800, 590, 330, sun, 0.9);
    disc(ctx, 800, 590, 58, sun);
    // The cone of Damavand, with snow down to its shoulders.
    const [px, py] = [470, 505];
    ctx.fillStyle = mix(ctx, py, 1000, [far, paper.at(-1)!]);
    ctx.beginPath();
    ctx.moveTo(-60, 1010);
    ctx.bezierCurveTo(200, 900, 330, 620, px - 44, py + 6);
    ctx.quadraticCurveTo(px, py - 14, px + 46, py + 4);
    ctx.bezierCurveTo(620, 640, 790, 890, 1120, 1010);
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = snow;
    ctx.beginPath();
    ctx.moveTo(px - 60, py - 30);
    ctx.lineTo(px + 60, py - 30);
    const tips = [0, 150, 40, 210, 70, 250, 60, 190, 30, 130, 0];
    for (const [i, tip] of tips.entries()) {
      ctx.lineTo(760 - i * 58, 640 + tip);
    }
    ctx.fill();
    ctx.fillStyle = `${far}55`;
    ctx.beginPath();
    ctx.moveTo(px + 20, py - 20);
    ctx.lineTo(px + 10, 640);
    ctx.lineTo(px + 70, 760);
    ctx.lineTo(px + 40, 1010);
    ctx.lineTo(1120, 1010);
    ctx.lineTo(px + 60, py - 20);
    ctx.fill();
    ctx.restore();
    hills(
      ctx,
      930,
      { height: 46, length: 150, shift: 0.8 },
      mix(ctx, 860, 1080, [near, `${near}bb`]),
    );
    hills(ctx, 1010, { height: 30, length: 210, shift: 3 }, near);
    // A lake between the hills and the firs.
    ctx.fillStyle = mix(ctx, 1040, 1260, [paper.at(-1)!, far]);
    ctx.fillRect(0, 1045, WIDTH, HEIGHT);
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 46; i += 1) {
      const y = between(random, 1055, 1250);
      const w = between(random, 30, 150);
      ctx.fillStyle = i % 3 === 0 ? sun : snow;
      ctx.fillRect(between(random, 0, WIDTH) - w / 2, y, w, 2.4);
    }
    ctx.globalAlpha = 1;
    hills(ctx, 1262, { height: 24, length: 190, shift: 1.4 }, front);
    for (let i = 0; i < 26; i += 1) {
      const side = i % 2 === 0 ? 1 : -1;
      const place = MIDDLE + side * between(random, 230, 545);
      const size = between(random, 120, 270) * (0.55 + Math.abs(place - MIDDLE) / 900);
      at(ctx, place, 1300, 0, () => {
        ctx.fillStyle = front;
        for (let k = 0; k < 6; k += 1) {
          const y = -size * (0.08 + k * 0.155);
          const w = size * 0.24 * (1 - k / 7);
          polygon(ctx, [
            [-w, y],
            [0, y - size * 0.3],
            [w, y],
          ]);
          ctx.fill();
        }
      });
    }
    for (const [bx, by, r] of [
      [250, 560, 26],
      [310, 530, 20],
      [205, 515, 17],
    ] as const) {
      gull(ctx, bx, by, r, near);
    }
  },
};

export const sea: Motif = {
  styles: ['nature'],
  fits: ['thanks', 'anniversary', 'condolence', 'recovery', 'birthday', 'newyear'],
  text: { x: MIDDLE, y: 90, w: 860, h: 480 },
  palettes: [
    {
      paper: ['#33235f', '#8a3b72', '#b8505a'],
      parts: ['#ffd27a', '#ff9a5e', '#4a2d62', '#1f1838', '#ffe9c4'],
      ink: '#fff7ee',
      accent: '#ffe09a',
    },
    {
      paper: ['#8fd3ef', '#c5ebf3', '#fdf5dc'],
      parts: ['#fff3c0', '#ffe29a', '#2f97ae', '#0e5f78', '#ffffff'],
      ink: '#123c50',
      accent: '#0b5a72',
    },
    {
      paper: ['#081a33', '#12355a', '#27608a'],
      parts: ['#f2f6e4', '#cfe3ef', '#15456d', '#061528', '#eaf4fb'],
      ink: '#f7fbff',
      accent: '#ffe9ae',
    },
  ],
  paint(ctx, { paper, parts }) {
    const [sun, warm, water, deep, foam] = parts as Five;
    const random = randomFrom(12);
    sky(ctx, paper);
    const line = 860;
    glow(ctx, 640, line - 60, 520, warm, 0.75);
    disc(ctx, 640, line - 50, 104, sun);
    ctx.globalAlpha = 0.45;
    for (const [x, y, w] of [
      [200, 640, 330],
      [330, 676, 240],
      [860, 610, 300],
      [930, 650, 220],
      [560, 735, 420],
    ] as const) {
      ctx.fillStyle = foam;
      ctx.beginPath();
      ctx.ellipse(x, y, w / 2, 9, 0, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = mix(ctx, line, HEIGHT, [warm, water, deep]);
    ctx.fillRect(0, line, WIDTH, HEIGHT);
    // The path of the sun on the water
    for (let i = 0; i < 90; i += 1) {
      const depth = (i / 90) ** 1.3;
      const y = line + 6 + depth * 400;
      const spread = 70 + depth * 220;
      const w = between(random, 30, 100) * (0.5 + depth);
      ctx.globalAlpha = 0.75 * (1 - depth * 0.8);
      ctx.fillStyle = sun;
      ctx.beginPath();
      ctx.ellipse(640 + between(random, -spread, spread) * 0.6, y, w / 2, 2 + depth * 4, 0, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const [y, height, shift, alpha] of [
      [1120, 12, 0, '55'],
      [1190, 16, 1.8, '88'],
      [1262, 18, 3.4, 'dd'],
    ] as const) {
      hills(ctx, y - 5, { height, length: 95, shift }, `${foam}66`);
      hills(ctx, y, { height, length: 95, shift }, `${deep}${alpha}`);
    }
    at(ctx, 300, line + 84, -0.03, () => {
      ctx.fillStyle = deep;
      ctx.beginPath();
      ctx.moveTo(-92, -8);
      ctx.quadraticCurveTo(-10, 6, 100, -14);
      ctx.quadraticCurveTo(80, 34, 40, 36);
      ctx.lineTo(-52, 36);
      ctx.quadraticCurveTo(-80, 26, -92, -8);
      ctx.fill();
      ctx.fillRect(-3, -220, 7, 220);
      ctx.fillStyle = foam;
      ctx.beginPath();
      ctx.moveTo(10, -212);
      ctx.quadraticCurveTo(96, -110, 92, -26);
      ctx.lineTo(10, -20);
      ctx.fill();
      ctx.fillStyle = warm;
      ctx.beginPath();
      ctx.moveTo(-8, -190);
      ctx.quadraticCurveTo(-70, -90, -72, -26);
      ctx.lineTo(-8, -20);
      ctx.fill();
    });
    for (const [x, y, r] of [
      [830, 700, 30],
      [905, 665, 22],
      [760, 650, 18],
      [190, 760, 20],
    ] as const) {
      gull(ctx, x, y, r, deep);
    }
  },
};

export const autumn: Motif = {
  styles: ['nature'],
  fits: ['mehregan', 'thanks', 'birthday', 'halloween', 'condolence'],
  text: { x: MIDDLE, y: 400, w: 680, h: 560 },
  palettes: [
    {
      paper: ['#fff6e4', '#fdebcb'],
      parts: ['#c23a1e', '#e8842a', '#f2b632', '#8a4a1f', '#7c8a3a'],
      ink: '#43291a',
      accent: '#a8331a',
    },
    {
      paper: ['#3a1a1c', '#5a2a20'],
      parts: ['#e0562c', '#f39a3c', '#ffd05a', '#a3602c', '#a3a04c'],
      ink: '#fff0db',
      accent: '#ffc66b',
    },
    {
      paper: ['#e6eef0', '#f3ede2'],
      parts: ['#8f2f3f', '#cf6a4a', '#e2a85a', '#5f4a44', '#6f8577'],
      ink: '#2f3438',
      accent: '#8f2f3f',
    },
  ],
  paint(ctx, { paper, parts }) {
    const random = randomFrom(35);
    sky(ctx, paper);
    glow(ctx, MIDDLE, 670, 600, parts[2]!, 0.22);
    const vein = `${paper[0]}99`;
    const maple = (r: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const [angle, far] of [
        [Math.PI, 0.2],
        [2.55, 0.5],
        [2.35, 0.34],
        [1.75, 0.82],
        [1.45, 0.48],
        [1.15, 0.7],
        [0.95, 0.98],
        [0.62, 0.62],
        [0.45, 0.72],
        [0.28, 0.5],
        [0.16, 0.8],
        [0, 1.08],
      ] as const) {
        ctx.lineTo(Math.sin(angle) * r * far, -Math.cos(angle) * r * far);
      }
      for (const [angle, far] of [
        [0.16, 0.8],
        [0.28, 0.5],
        [0.45, 0.72],
        [0.62, 0.62],
        [0.95, 0.98],
        [1.15, 0.7],
        [1.45, 0.48],
        [1.75, 0.82],
        [2.35, 0.34],
        [2.55, 0.5],
      ] as const) {
        ctx.lineTo(-Math.sin(angle) * r * far, -Math.cos(angle) * r * far);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = vein;
      ctx.lineWidth = r * 0.03;
      ctx.beginPath();
      for (const angle of [0, 0.95, -0.95, 1.75, -1.75]) {
        ctx.moveTo(0, r * 0.1);
        ctx.lineTo(Math.sin(angle) * r * 0.8, -Math.cos(angle) * r * 0.8);
      }
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = r * 0.06;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(0, r * 0.5, r * 0.16, r * 0.75);
      ctx.stroke();
    };
    const oak = (r: number, color: string) => veinedLeaf(ctx, r * 1.7, r * 0.7, color, vein);
    const sprig = (r: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, r);
      ctx.lineTo(0, -r);
      ctx.stroke();
      for (let i = 0; i < 5; i += 1) {
        for (const side of [-1, 1]) {
          at(ctx, 0, r * (0.7 - i * 0.36), side * 0.95, () => leaf(ctx, r * 0.55, r * 0.16, color));
        }
      }
    };
    const kinds = [maple, oak, sprig, maple, oak];
    const placed: [number, number, number][] = [];
    for (let i = 0; i < 3000 && placed.length < 74; i += 1) {
      const [x, y] = [random() * WIDTH, random() * HEIGHT];
      const away = Math.hypot((x - MIDDLE) / 470, (y - 680) / 500);
      if (away < 0.98) continue;
      const r = between(random, 46, 92) * Math.min(1, 0.45 + (away - 0.95) * 1.7);
      if (placed.some(([px, py, pr]) => Math.hypot(px - x, py - y) < (pr + r) * 0.78)) continue;
      placed.push([x, y, r]);
      at(ctx, x, y, random() * TAU, () => pick(random, kinds)(r, pick(random, parts)));
    }
  },
};
