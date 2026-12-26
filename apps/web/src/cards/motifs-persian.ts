/** Motifs after the arts of Iran: carpets, book paintings, lacquer, cashmere and colored windows. */
import {
  at,
  between,
  disc,
  flower,
  glow,
  HEIGHT,
  hills,
  leaf,
  lobes,
  palmette,
  pick,
  quarters,
  randomFrom,
  rose,
  sky,
  TAU,
  tendril,
  WIDTH,
  type Context,
} from './draw';
import { MIDDLE, type Motif } from './motif';

type Five = [string, string, string, string, string];

export const carpet: Motif = {
  styles: ['persian'],
  fits: ['nowruz', 'mehregan', 'wedding', 'yalda', 'anniversary', 'thanks'],
  text: { x: MIDDLE, y: 415, w: 500, h: 520 },
  palettes: [
    {
      paper: ['#8c1c2b', '#7a1424'],
      parts: ['#14284f', '#e2b45c', '#f6ead0', '#3f7f86', '#d9707a'],
      panel: '#f6ead0',
      ink: '#2b1c22',
      accent: '#8c1c2b',
    },
    {
      paper: ['#1d3d6b', '#17335c'],
      parts: ['#7c1f2c', '#dcb365', '#f4ecd8', '#6fa3a0', '#e08d6d'],
      panel: '#f4ecd8',
      ink: '#1b2438',
      accent: '#a02a35',
    },
    {
      paper: ['#1f5a52', '#184a44'],
      parts: ['#5b2333', '#e6bf73', '#fbf1dc', '#8bb58c', '#e79a86'],
      panel: '#fbf1dc',
      ink: '#20302c',
      accent: '#1f6a5c',
    },
  ],
  paint(ctx, { paper, parts }) {
    const [border, gold, cream, green, pink] = parts as Five;
    const field = paper[0]!;
    const band = (inset: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(inset, inset, WIDTH - 2 * inset, HEIGHT - 2 * inset);
    };
    band(0, border);
    band(16, gold);
    band(22, cream);
    band(44, border);
    band(168, gold);
    band(174, cream);
    band(196, field);
    // Small beads on the two light bands.
    const along = (inset: number, step: number, draw: (i: number) => void) => {
      const [w, h] = [WIDTH - 2 * inset, HEIGHT - 2 * inset];
      for (const [x, y, length, turn] of [
        [inset, inset, w, 0],
        [WIDTH - inset, inset, h, Math.PI / 2],
        [WIDTH - inset, HEIGHT - inset, w, Math.PI],
        [inset, HEIGHT - inset, h, -Math.PI / 2],
      ] as const) {
        const count = Math.round(length / step);
        for (let i = 0; i < count; i += 1) {
          at(ctx, x, y, turn, () => {
            ctx.translate(((i + 0.5) / count) * length, 0);
            draw(i);
          });
        }
      }
    };
    for (const inset of [33, 185])
      along(inset, 27, (i) => disc(ctx, 0, 0, 6, i % 2 ? field : green));
    // The main border: a wavy stem between lotus flowers and rosettes.
    along(106, 109, (i) => {
      const out = i % 2 === 0;
      ctx.strokeStyle = gold;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-55, 0);
      ctx.bezierCurveTo(-30, out ? 44 : -44, 30, out ? 44 : -44, 55, 0);
      ctx.stroke();
      for (const side of [-1, 1]) {
        at(ctx, side * 34, out ? 30 : -30, side * (out ? 0.7 : 2.4), () =>
          leaf(ctx, 34, 13, green),
        );
      }
      if (out) at(ctx, 0, 40, 0, () => palmette(ctx, 72, [pink, cream, field]));
      else flower(ctx, [0, 0, 32], { outer: cream, inner: gold, heart: field }, 8);
    });
    // The field: curled stems with flowers, and the corners of the medallion.
    quarters(ctx, () => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(196, 196, MIDDLE - 196, HEIGHT / 2 - 196);
      ctx.clip();
      for (const [x, y, r, turn, side] of [
        [500, 262, 52, 0, 1],
        [262, 600, 54, 1.4, -1],
        [440, 330, 46, 2.2, -1],
        [300, 490, 44, 0.4, 1],
      ] as const) {
        tendril(ctx, [x, y, r], { turn, side, color: gold, leaves: green });
        flower(ctx, [x, y, 19], { outer: cream, inner: pink, heart: gold }, 7);
      }
      for (const [size, color] of [
        [262, gold],
        [252, border],
      ] as const) {
        lobes(ctx, [196, 196, size, size * 1.16], 16, 0.12);
        ctx.fillStyle = color;
        ctx.fill();
      }
      tendril(ctx, [290, 262, 56], { turn: 2.6, color: gold, leaves: pink });
      tendril(ctx, [252, 372, 44], { turn: 0.5, side: -1, color: gold, leaves: green });
      at(ctx, 200, 200, 2.35, () => palmette(ctx, 92, [pink, cream, field]));
      ctx.restore();
    });
    // The medallion, with a pendant at each end.
    for (const [y, turn] of [
      [318, 0],
      [HEIGHT - 318, Math.PI],
    ] as const) {
      at(ctx, MIDDLE, y, turn, () => {
        ctx.translate(0, 26);
        palmette(ctx, 128, [gold, border, pink]);
      });
    }
    for (const [grow, color] of [
      [26, gold],
      [19, border],
      [4, gold],
      [0, cream],
    ] as const) {
      lobes(ctx, [MIDDLE, HEIGHT / 2, 318 + grow, 372 + grow], 16, 0.09);
      ctx.fillStyle = color;
      ctx.fill();
    }
  },
};

function blossomTree(
  ctx: Context,
  [x, y, size]: readonly [number, number, number],
  { bark, petal, heart }: { bark: string; petal: string; heart: string },
  seed: number,
): void {
  const random = randomFrom(seed);
  const buds: [number, number][] = [];
  const branch = (px: number, py: number, angle: number, length: number, width: number) => {
    const bend = between(random, -0.35, 0.35);
    const [qx, qy] = [px + Math.sin(angle) * length, py - Math.cos(angle) * length];
    ctx.strokeStyle = bark;
    ctx.lineCap = 'round';
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(
      px + Math.sin(angle + bend) * length * 0.5,
      py - Math.cos(angle + bend) * length * 0.5,
      qx,
      qy,
    );
    ctx.stroke();
    if (width < 9) buds.push([(px + qx) / 2, (py + qy) / 2], [qx, qy]);
    if (length < size * 0.12) return;
    for (const side of [-1, 1]) {
      const next = angle + side * between(random, 0.35, 0.75);
      branch(qx, qy, next, length * between(random, 0.68, 0.84), width * 0.66);
    }
  };
  branch(x, y, -0.12, size * 0.34, size * 0.05);
  for (const [bx, by] of buds) {
    const r = size * between(random, 0.022, 0.036);
    flower(ctx, [bx, by, r], { outer: petal, inner: '#ffffff', heart }, 5, random() * TAU);
  }
}

function gazelle(ctx: Context, x: number, y: number, size: number, side: 1 | -1, color: string) {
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

/** The long clouds with curls that Persian painters took over from China. */
function curledCloud(ctx: Context, x: number, y: number, size: number, color: string): void {
  at(ctx, x, y, 0, () => {
    ctx.scale(size, size);
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineWidth = 0.09;
    ctx.beginPath();
    ctx.moveTo(-1.5, 0.12);
    ctx.bezierCurveTo(-0.9, 0.3, -0.6, -0.15, 0, 0.08);
    ctx.bezierCurveTo(0.6, 0.3, 0.9, 0, 1.6, 0.16);
    ctx.stroke();
    for (const [px, r] of [
      [-0.62, 0.22],
      [-0.05, 0.3],
      [0.55, 0.2],
    ] as const) {
      ctx.beginPath();
      ctx.arc(px, -r * 0.35, r, 0.5, 5.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px + r * 0.1, -r * 0.3, r * 0.4, 0, TAU * 0.7);
      ctx.stroke();
    }
  });
}

export const miniature: Motif = {
  styles: ['persian', 'nature'],
  fits: ['nowruz', 'mehregan', 'anniversary', 'thanks', 'birthday', 'valentine'],
  text: { x: MIDDLE, y: 150, w: 560, h: 450 },
  palettes: [
    {
      paper: ['#e3b44b', '#efca72'],
      parts: ['#f7eedb', '#1f3f7a', '#c9b6dc', '#8fc3b4', '#2d6b4f'],
      panel: '#fbf4e2',
      ink: '#2c2433',
      accent: '#1f3f7a',
    },
    {
      paper: ['#24427c', '#3f68a5'],
      parts: ['#f5ead2', '#a8323a', '#e5b7a0', '#a9c99a', '#23604f'],
      panel: '#fbf4e2',
      ink: '#26303f',
      accent: '#a8323a',
    },
    {
      paper: ['#f0c9a8', '#f6dfc4'],
      parts: ['#efe3cf', '#1e6a6a', '#d9a0ae', '#b7cf9e', '#2f6446'],
      panel: '#fffaf0',
      ink: '#33292b',
      accent: '#9c3b55',
    },
  ],
  paint(ctx, { paper, parts, panel }) {
    const [margin, blue, lilac, mint, dark] = parts as Five;
    const random = randomFrom(17);
    // The margin of a manuscript, sprinkled with gold.
    ctx.fillStyle = margin;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    for (let i = 0; i < 420; i += 1) {
      ctx.globalAlpha = between(random, 0.3, 0.9);
      disc(ctx, random() * WIDTH, random() * HEIGHT, between(random, 1, 3.6), '#c9972f');
    }
    ctx.globalAlpha = 1;
    for (const [inset, color] of [
      [54, blue],
      [60, '#d8a93e'],
      [68, margin],
      [72, blue],
    ] as const) {
      ctx.fillStyle = color;
      ctx.fillRect(inset, inset, WIDTH - 2 * inset, HEIGHT - 2 * inset);
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(76, 76, WIDTH - 152, HEIGHT - 152);
    ctx.clip();
    sky(ctx, paper);
    for (const [x, y, size] of [
      [150, 190, 44],
      [945, 300, 46],
      [160, 520, 40],
      [930, 130, 36],
    ] as const) {
      curledCloud(ctx, x, y, size, '#ffffffcc');
    }
    // Rocks like corals, in the soft colors that no real rock has.
    const rocks = (base: number, height: number, color: string, shift: number) => {
      for (let i = 0; i < 9; i += 1) {
        const x = 60 + i * 122 + shift;
        const tall = height * between(random, 0.55, 1);
        const fill = ctx.createLinearGradient(0, base - tall, 0, base + 80);
        fill.addColorStop(0, color);
        fill.addColorStop(1, '#ffffff');
        for (const [dx, r, up] of [
          [-46, 46, 0.55],
          [44, 42, 0.68],
          [0, 56, 1],
        ] as const) {
          ctx.fillStyle = fill;
          ctx.strokeStyle = `${blue}66`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(x + dx - r * 1.5, base + 90);
          ctx.quadraticCurveTo(
            x + dx - r * 1.2,
            base - tall * up,
            x + dx,
            base - tall * up - r * 0.5,
          );
          ctx.quadraticCurveTo(x + dx + r * 1.4, base - tall * up, x + dx + r * 1.4, base + 90);
          ctx.fill();
          ctx.stroke();
        }
      }
    };
    rocks(800, 190, lilac, 0);
    rocks(870, 120, mint, 60);
    const meadow = ctx.createLinearGradient(0, 850, 0, 1280);
    meadow.addColorStop(0, mint);
    meadow.addColorStop(1, dark);
    hills(ctx, 890, { height: 16, length: 190, shift: 1 }, meadow);
    // A stream with stones and flowers at its banks.
    const stream = () => {
      ctx.beginPath();
      ctx.moveTo(505, 880);
      ctx.bezierCurveTo(660, 960, 330, 1020, 480, 1110);
      ctx.bezierCurveTo(580, 1180, 420, 1230, 380, 1300);
    };
    ctx.lineCap = 'butt';
    for (const [width, color] of [
      [92, `${dark}88`],
      [78, '#dfeef5'],
      [64, '#8fbdd8'],
    ] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      stream();
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffffffaa';
    ctx.lineWidth = 3;
    for (const shift of [-16, 4, 20]) {
      ctx.save();
      ctx.translate(shift, 0);
      stream();
      ctx.stroke();
      ctx.restore();
    }
    for (let i = 0; i < 120; i += 1) {
      const [x, y] = [between(random, 90, 990), between(random, 930, 1265)];
      if (Math.abs(x - 470) < 120) continue;
      const color = pick(random, ['#d8485a', '#ffffff', '#f2c14e', '#7a62b8']);
      for (const lean of [-0.5, 0, 0.5]) at(ctx, x, y, lean, () => leaf(ctx, 26, 5, dark));
      flower(ctx, [x, y - 24, 10], { outer: color, inner: '#ffffff88', heart: '#f2c14e' }, 5);
    }
    // The cypress stands for the lover, and the tree in blossom for the beloved.
    at(ctx, 190, 1060, 0, () => {
      ctx.fillStyle = '#6b4a34';
      ctx.fillRect(-9, -20, 18, 60);
      leaf(ctx, 440, 88, dark);
      for (let i = 0; i < 26; i += 1) {
        const y = -30 - i * 14;
        const w = Math.sin((i / 27) * Math.PI) * 38;
        ctx.strokeStyle = `${mint}77`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(((i % 3) - 1) * w * 0.7, y, 13, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      }
    });
    blossomTree(ctx, [905, 1080, 480], { bark: '#6b4a34', petal: '#f6a9b8', heart: '#c2334d' }, 8);
    gazelle(ctx, 690, 1150, 112, 1, '#b9713f');
    gazelle(ctx, 290, 1190, 92, 1, '#c98a55');
    ctx.restore();
    // The panel for the text.
    for (const [grow, color] of [
      [26, blue],
      [20, '#e2b64f'],
      [8, blue],
      [4, '#e2b64f'],
      [0, panel!],
    ] as const) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(MIDDLE - 312 - grow, 126 - grow, 624 + 2 * grow, 498 + 2 * grow, 10);
      ctx.fill();
    }
    for (const [x, y, turn] of [
      [MIDDLE - 312, 126, 2.35],
      [MIDDLE + 312, 126, -2.35],
      [MIDDLE - 312, 624, 0.78],
      [MIDDLE + 312, 624, -0.78],
    ] as const) {
      at(ctx, x, y, turn, () => palmette(ctx, 58, ['#e2b64f', blue, '#ffffff']));
    }
  },
};

/** The bird of the poems, who sings for the rose. */
function nightingale(ctx: Context, colors: readonly [string, string, string, string]): void {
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

export const lacquer: Motif = {
  styles: ['persian', 'flowers'],
  fits: ['valentine', 'mother', 'birthday', 'anniversary', 'wedding', 'nowruz', 'thanks'],
  text: { x: MIDDLE, y: 120, w: 800, h: 480 },
  palettes: [
    {
      paper: ['#fbf0d9', '#f3dfb8'],
      parts: ['#b3243f', '#e2596f', '#f9b9bb', '#4c7a4a', '#7fa564'],
      ink: '#3a2a22',
      accent: '#a3213b',
    },
    {
      paper: ['#1c1512', '#33211a'],
      parts: ['#9e2338', '#dd5b62', '#f7c1b0', '#5d7d3f', '#93a95a'],
      ink: '#f8e8c8',
      accent: '#f0bd62',
    },
    {
      paper: ['#0f3f46', '#1b5a5c'],
      parts: ['#c2476b', '#ee8ea2', '#ffe0dd', '#5f9a6b', '#a0c78b'],
      ink: '#fdf3dd',
      accent: '#ffc9b8',
    },
  ],
  paint(ctx, { paper, parts, accent }) {
    const [dark, color, light, green, pale] = parts as Five;
    const random = randomFrom(9);
    sky(ctx, paper);
    glow(ctx, MIDDLE, 980, 620, light, 0.2);
    // The fine frame of a lacquered pen case.
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(38, 38, WIDTH - 76, HEIGHT - 76);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(50, 50, WIDTH - 100, HEIGHT - 100);
    const stems = [
      [120, 1300, 200, 1000, 330, 900, 420, 760],
      [120, 1300, 330, 1180, 560, 1130, 760, 1090],
      [120, 1300, 150, 1080, 130, 900, 170, 770],
      [760, 1090, 860, 1060, 930, 980, 950, 860],
      [330, 1185, 420, 1240, 560, 1270, 680, 1262],
    ] as const;
    ctx.strokeStyle = green;
    ctx.lineCap = 'round';
    for (const [i, [x, y, ax, ay, bx, by, tx, ty]] of stems.entries()) {
      ctx.lineWidth = i < 2 ? 13 : 8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(ax, ay, bx, by, tx, ty);
      ctx.stroke();
    }
    const spray = (x: number, y: number, angle: number, size = 1) => {
      at(ctx, x, y, angle, () => {
        for (const [dy, lean] of [
          [0, 0],
          [18, 0.85],
          [18, -0.85],
          [44, 0.95],
          [44, -0.95],
        ] as const) {
          at(ctx, 0, dy * size, lean, () => {
            leaf(ctx, 74 * size, 22 * size, random() > 0.4 ? green : pale);
            ctx.strokeStyle = `${paper[0]}88`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.lineTo(0, 0);
            ctx.lineTo(0, -58 * size);
            ctx.stroke();
          });
        }
      });
    };
    for (const [x, y, angle, size] of [
      [205, 985, -1.2, 1.1],
      [270, 915, 1.6, 1],
      [365, 800, -0.9, 1],
      [440, 775, 0.7, 0.9],
      [130, 900, -0.8, 0.9],
      [205, 800, 0.8, 0.9],
      [440, 1160, 0.2, 1.1],
      [560, 1140, 2.8, 1],
      [880, 1010, 1.4, 1.1],
      [975, 890, 0.7, 0.9],
      [900, 880, -0.8, 0.9],
      [330, 1195, 2.6, 1],
      [650, 1262, 1.2, 1],
      [240, 1270, 1.9, 1.1],
      [850, 1130, 2.2, 1],
    ] as const) {
      spray(x, y, angle, size);
    }
    const red = [dark, color, light] as const;
    const soft = [color, light, '#ffffff'] as const;
    const bud = (x: number, y: number, angle: number) => {
      at(ctx, x, y, angle, () => {
        leaf(ctx, 74, 30, color);
        leaf(ctx, 70, 14, dark);
        for (const lean of [-0.45, 0.45]) at(ctx, 0, 6, lean, () => leaf(ctx, 46, 12, green));
      });
    };
    bud(172, 780, -0.1);
    bud(955, 866, 0.15);
    bud(690, 1262, 1.5);
    rose(ctx, [420, 745, 88], soft, 0.4);
    rose(ctx, [262, 1090, 142], red, 0.1);
    rose(ctx, [880, 1175, 118], red, 0.8);
    rose(ctx, [470, 1220, 78], soft, 0.2);
    rose(ctx, [118, 1235, 84], soft, 1);
    at(ctx, 690, 985, 0, () => nightingale(ctx, ['#7d5a3c', '#f2d8a7', '#3d6d7a', '#d99a4e']));
  },
};

export const illumination: Motif = {
  styles: ['persian', 'religious'],
  fits: ['mawlid', 'ghadir', 'mahdi', 'fitr', 'ramadan', 'graduation', 'thanks', 'wedding'],
  text: { x: MIDDLE, y: 425, w: 480, h: 500 },
  palettes: [
    {
      paper: ['#12265c', '#0d1c47'],
      parts: ['#d9a93f', '#f7dc94', '#2f6fb0', '#c8453f', '#ffffff'],
      panel: '#fdf6e3',
      ink: '#1a2547',
      accent: '#9a6a10',
    },
    {
      paper: ['#0c4a45', '#083833'],
      parts: ['#dcb04a', '#f8e2a4', '#3b9a83', '#b4433a', '#ffffff'],
      panel: '#fdf8e8',
      ink: '#123732',
      accent: '#0f6f5c',
    },
    {
      paper: ['#f7ecd2', '#efdfb9'],
      parts: ['#c08d25', '#7c5a14', '#2d5f9e', '#b03a3a', '#1f3f78'],
      panel: '#fffdf6',
      ink: '#2b2a3c',
      accent: '#1f4c8c',
    },
  ],
  paint(ctx, { paper, parts, panel }) {
    const [gold, light, blue, red, white] = parts as Five;
    const y = HEIGHT / 2;
    sky(ctx, paper);
    quarters(ctx, () => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, MIDDLE, y);
      ctx.clip();
      for (const [tx, ty, r, turn, side] of [
        [200, 190, 92, 0.4, 1],
        [370, 150, 70, 2.6, -1],
        [150, 370, 74, 1.4, -1],
        [500, 112, 54, 0.2, 1],
        [112, 520, 54, 2, 1],
      ] as const) {
        tendril(ctx, [tx, ty, r], { turn, side, color: gold, leaves: light });
        flower(ctx, [tx, ty, r * 0.3], { outer: red, inner: white, heart: gold }, 7);
      }
      at(ctx, 62, 62, 2.35, () => palmette(ctx, 112, [gold, blue, white]));
      ctx.restore();
    });
    for (const [inset, width, color] of [
      [24, 5, gold],
      [36, 2, light],
      [44, 2, gold],
    ] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.strokeRect(inset, inset, WIDTH - 2 * inset, HEIGHT - 2 * inset);
    }
    // The sun of a frontispiece, with fine rays.
    const count = 32;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * TAU;
      at(ctx, MIDDLE, y, angle, () => {
        ctx.strokeStyle = gold;
        ctx.lineWidth = 3;
        ctx.beginPath();
        const far = i % 2 === 0 ? 516 : 484;
        ctx.lineTo(0, -430);
        ctx.lineTo(0, -far);
        ctx.stroke();
        disc(ctx, 0, -far, 5, light);
        disc(ctx, 0, -far + 20, 3, red);
      });
    }
    const oval = (grow: number, bays: number, depth: number, color: string) => {
      lobes(ctx, [MIDDLE, y, 340 + grow, 392 + grow], bays, depth);
      ctx.fillStyle = color;
      ctx.fill();
    };
    oval(104, 32, 0.07, gold);
    oval(97, 32, 0.07, blue);
    for (let i = 0; i < 32; i += 1) {
      const angle = (i / 32) * TAU;
      const [px, py] = [MIDDLE + Math.cos(angle) * 382, y + Math.sin(angle) * 434];
      at(ctx, px, py, angle + Math.PI / 2, () => {
        palmette(ctx, i % 2 === 0 ? 46 : 32, [light, i % 2 === 0 ? red : gold, white]);
      });
    }
    oval(28, 16, 0.05, gold);
    oval(20, 16, 0.05, paper[1]!);
    oval(6, 16, 0.05, gold);
    oval(0, 16, 0.05, panel!);
  },
};

function boteh(ctx: Context): void {
  ctx.beginPath();
  ctx.moveTo(0.38, -1);
  ctx.bezierCurveTo(-0.15, -1, -0.56, -0.45, -0.56, 0.05);
  ctx.bezierCurveTo(-0.56, 0.4, -0.3, 0.62, 0, 0.62);
  ctx.bezierCurveTo(0.33, 0.62, 0.56, 0.38, 0.56, 0.08);
  ctx.bezierCurveTo(0.56, -0.24, 0.34, -0.34, 0.18, -0.5);
  ctx.bezierCurveTo(0.04, -0.66, 0.1, -0.86, 0.38, -1);
  ctx.closePath();
}

export const paisley: Motif = {
  styles: ['persian'],
  fits: ['mehregan', 'wedding', 'yalda', 'nowruz', 'mother', 'thanks'],
  text: { x: MIDDLE, y: 385, w: 620, h: 580 },
  palettes: [
    {
      paper: ['#a3182f', '#8a1027'],
      parts: ['#f0c265', '#1c6b62', '#fbe9c9', '#e06a3c', '#5d0d1f'],
      panel: '#fff5e1',
      ink: '#3a1a20',
      accent: '#a3182f',
    },
    {
      paper: ['#123c4d', '#0e3040'],
      parts: ['#e7b75c', '#b23a48', '#f6ead2', '#4c9a94', '#08202b'],
      panel: '#fbf3e0',
      ink: '#142d38',
      accent: '#a53343',
    },
    {
      paper: ['#f2dfc0', '#ead2ab'],
      parts: ['#b8862f', '#8d2f3c', '#fffaf0', '#3d7a78', '#d1b080'],
      panel: '#fffaf0',
      ink: '#38291f',
      accent: '#8d2f3c',
    },
  ],
  paint(ctx, { paper, parts, panel }) {
    const [gold, second, light, warm, shade] = parts as Five;
    sky(ctx, paper);
    for (let row = -1; row < 9; row += 1) {
      for (let column = -1; column < 7; column += 1) {
        const x = column * 190 + (row % 2 === 0 ? 65 : 160);
        const y = row * 178 + 90;
        const turned = row % 2 === 0;
        at(ctx, x, y, turned ? 0.12 : -0.12, () => {
          ctx.scale(turned ? 1 : -1, 1);
          for (const [size, color] of [
            [98, gold],
            [90, turned ? second : warm],
            [74, light],
            [66, turned ? warm : second],
          ] as const) {
            ctx.save();
            ctx.translate(0, (98 - size) * 0.1);
            ctx.scale(size, size);
            boteh(ctx);
            ctx.fillStyle = color;
            ctx.fill();
            ctx.restore();
          }
          for (let i = 0; i < 15; i += 1) {
            const angle = (i / 15) * TAU;
            disc(ctx, Math.cos(angle) * 44, 5 + Math.sin(angle) * 43, 3.6, gold);
          }
          flower(ctx, [0, 8, 32], { outer: light, inner: gold, heart: shade }, 8);
          at(ctx, 4, -30, 0.25, () => leaf(ctx, 34, 9, gold));
        });
        // Small sprigs between them.
        at(ctx, x + 95, y + 4, 0, () => {
          for (const lean of [-0.8, 0, 0.8]) {
            at(ctx, 0, 22, lean, () => leaf(ctx, 40, 9, gold));
          }
          disc(ctx, 0, -20, 6, light);
        });
      }
    }
    const plate = (grow: number, color: string) => {
      lobes(ctx, [MIDDLE, HEIGHT / 2, 408 + grow, 392 + grow], 12, 0.07);
      ctx.fillStyle = color;
      ctx.fill();
    };
    plate(44, shade);
    plate(36, gold);
    plate(26, paper[0]!);
    for (let i = 0; i < 48; i += 1) {
      const angle = (i / 48) * TAU;
      const far = 1 - 0.07 + 0.07 * Math.abs(Math.cos(6 * angle)) ** 0.7;
      const [rx, ry] = [(408 + 14) * far, (392 + 14) * far];
      disc(ctx, MIDDLE + Math.cos(angle) * rx, HEIGHT / 2 + Math.sin(angle) * ry, 6, light);
    }
    plate(3, gold);
    plate(-3, panel!);
  },
};

export const orosi: Motif = {
  styles: ['persian'],
  fits: ['yalda', 'nowruz', 'mehregan', 'fitr', 'graduation', 'anniversary'],
  text: { x: MIDDLE, y: 775, w: 760, h: 480 },
  palettes: [
    {
      paper: ['#3a2115', '#4b2c1b'],
      parts: ['#d8263b', '#1f5fc4', '#f5b625', '#1f9a68', '#f4f0e0'],
      ink: '#fdf0da',
      accent: '#ffce62',
    },
    {
      paper: ['#1b2430', '#27323f'],
      parts: ['#e0567c', '#3aa0d8', '#ffd35c', '#58c1a0', '#f3f6f7'],
      ink: '#f4f8fb',
      accent: '#ffd884',
    },
    {
      paper: ['#f4ead9', '#ead9be'],
      parts: ['#c93a3f', '#2b67b1', '#eba92a', '#2f8f6a', '#fffdf4'],
      ink: '#3a271a',
      accent: '#a02d33',
    },
  ],
  paint(ctx, { paper, parts }) {
    const [red, blue, yellow, green, clear] = parts as Five;
    const wood = paper[0]!;
    const [x, y] = [MIDDLE, 690];
    sky(ctx, paper);
    const glass = (color: string) => {
      const fill = ctx.createRadialGradient(x, y, 40, x, y, 620);
      fill.addColorStop(0, '#ffffff');
      fill.addColorStop(0.28, color);
      fill.addColorStop(1, color);
      return fill;
    };
    const pane = (from: number, to: number, a: number, b: number, color: string) => {
      ctx.fillStyle = glass(color);
      ctx.beginPath();
      ctx.arc(x, y, to, Math.PI + a, Math.PI + b);
      ctx.arc(x, y, from, Math.PI + b, Math.PI + a, true);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    ctx.strokeStyle = wood;
    ctx.lineWidth = 11;
    const colors = [red, yellow, blue, clear, green, yellow];
    for (const [from, to, count, shift] of [
      [0, 90, 4, 0],
      [90, 200, 8, 1],
      [200, 320, 12, 3],
      [320, 440, 16, 0],
      [440, 500, 32, 2],
    ] as const) {
      for (let i = 0; i < count; i += 1) {
        const [a, b] = [(i / count) * Math.PI, ((i + 1) / count) * Math.PI];
        // The colors are the same on both sides.
        const place = Math.min(i, count - 1 - i);
        pane(from, to, a, b, colors[(place + shift) % colors.length]!);
      }
    }
    // Pointed arches of wood on top of the glass.
    ctx.lineWidth = 9;
    for (let i = 0; i < 8; i += 1) {
      const [a, b] = [(i / 8) * Math.PI, ((i + 1) / 8) * Math.PI];
      const middle = (a + b) / 2;
      const point = (angle: number, far: number) =>
        [x - Math.cos(angle) * far, y - Math.sin(angle) * far] as const;
      ctx.beginPath();
      ctx.moveTo(...point(a, 205));
      ctx.quadraticCurveTo(...point(a + 0.02, 330), ...point(middle, 430));
      ctx.quadraticCurveTo(...point(b - 0.02, 330), ...point(b, 205));
      ctx.stroke();
      const [px, py] = point(middle, 300);
      flower(ctx, [px, py, 34], { outer: clear, inner: yellow, heart: red }, 8);
    }
    // The corners, with small round panes.
    for (const side of [-1, 1]) {
      for (const [dx, dy, r, color] of [
        [470, -560, 46, blue],
        [370, -590, 34, red],
        [492, -455, 32, yellow],
        [290, -618, 22, green],
        [505, -375, 20, green],
      ] as const) {
        disc(ctx, x + side * dx, y + dy, r, glass(color));
        ctx.stroke();
      }
    }
    // Light falls through the window onto the wood.
    ctx.save();
    ctx.globalAlpha = 0.16;
    for (const [i, color] of [red, yellow, blue, green, yellow, red].entries()) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(130 + i * 137, 705);
      ctx.lineTo(265 + i * 137, 705);
      ctx.lineTo(205 + i * 150, HEIGHT);
      ctx.lineTo(40 + i * 150, HEIGHT);
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = wood;
    ctx.fillRect(0, 686, WIDTH, 28);
    ctx.fillStyle = yellow;
    ctx.fillRect(0, 697, WIDTH, 4);
    ctx.strokeStyle = `${yellow}aa`;
    ctx.lineWidth = 3;
    ctx.strokeRect(46, 748, WIDTH - 92, HEIGHT - 794);
  },
};
