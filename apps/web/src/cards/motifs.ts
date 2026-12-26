import {
  at,
  between,
  disc,
  flower,
  glow,
  HEIGHT,
  leaf,
  pick,
  polygon,
  randomFrom,
  sky,
  sparkle,
  star8,
  TAU,
  WIDTH,
  type Context,
} from './draw';

export const OCCASIONS = ['birthday', 'anniversary', 'nowruz', 'yalda'] as const;
export type Occasion = (typeof OCCASIONS)[number];

export interface Palette {
  /** The paper, from top to bottom. */
  readonly paper: readonly string[];
  /** The colors of the drawing. What each one is for depends on the motif. */
  readonly parts: readonly string[];
  readonly ink: string;
  /** For the name and the lines that stand out. */
  readonly accent: string;
}

export interface Motif {
  /** The occasions that it is offered for first. */
  readonly fits: readonly Occasion[];
  readonly palettes: readonly [Palette, Palette, Palette];
  /** Where the text is: middle, top, width and height. */
  readonly text: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  paint(ctx: Context, palette: Palette): void;
}

const MIDDLE = WIDTH / 2;

const confetti: Motif = {
  fits: ['birthday'],
  text: { x: MIDDLE, y: 300, w: 700, h: 750 },
  palettes: [
    {
      paper: ['#2a1458', '#54207c'],
      parts: ['#ff5d8f', '#ffc53d', '#35d0ba', '#7aa7ff', '#ffffff'],
      ink: '#ffffff',
      accent: '#ffd25e',
    },
    {
      paper: ['#fff6e6', '#ffe6d2'],
      parts: ['#f0476c', '#ff9f1c', '#1ea896', '#3b6fe0', '#6a3fa0'],
      ink: '#3a2150',
      accent: '#c92a55',
    },
    {
      paper: ['#04363d', '#07565a'],
      parts: ['#ffd166', '#ff7b54', '#8be8cb', '#f7f3e3', '#ef5d8c'],
      ink: '#f7f3e3',
      accent: '#ffd166',
    },
  ],
  paint(ctx, { paper, parts }) {
    const random = randomFrom(11);
    sky(ctx, paper);
    glow(ctx, MIDDLE, 660, 700, parts[0]!, 0.16);
    const placed: [number, number, number][] = [];
    for (let i = 0; i < 2200 && placed.length < 230; i += 1) {
      const [x, y] = [random() * WIDTH, random() * HEIGHT];
      // Dense at the border, and nothing where the text is.
      const away = Math.hypot((x - MIDDLE) / 500, (y - 670) / 590);
      if (away < 0.86 || random() > (away - 0.8) * 2.4) continue;
      const r = between(random, 9, 17 + 24 * Math.min(1, away - 0.7));
      if (placed.some(([px, py, pr]) => Math.hypot(px - x, py - y) < pr + r + 7)) continue;
      placed.push([x, y, r]);
      const color = pick(random, parts);
      at(ctx, x, y, random() * TAU, () => {
        ctx.fillStyle = color;
        ctx.strokeStyle = color;
        ctx.lineWidth = r * 0.42;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const kind = Math.floor(random() * 6);
        if (kind === 0) ctx.arc(0, 0, r * 0.7, 0, TAU);
        else if (kind === 1) ctx.roundRect(-r, -r * 0.38, r * 2, r * 0.76, r * 0.38);
        else if (kind === 2)
          polygon(
            ctx,
            [0, 1, 2].map((k) => [Math.cos((k * TAU) / 3) * r, Math.sin((k * TAU) / 3) * r]),
          );
        else if (kind === 3) ctx.rect(-r * 0.6, -r * 0.6, r * 1.2, r * 1.2);
        else if (kind === 4) {
          ctx.arc(0, 0, r * 0.75, 0, TAU / 2);
          return ctx.stroke();
        } else {
          ctx.moveTo(-r * 1.6, 0);
          ctx.bezierCurveTo(-r * 0.8, -r * 1.6, -r * 0.4, r * 1.6, r * 0.3, 0);
          ctx.bezierCurveTo(r * 0.7, -r, r * 1.1, -r * 0.6, r * 1.6, r * 0.2);
          return ctx.stroke();
        }
        ctx.fill();
      });
    }
  },
};

function cloud(ctx: Context, x: number, y: number, size: number, color: string): void {
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [dx, dy, r] of [
    [-1.1, 0.1, 0.55],
    [-0.4, -0.25, 0.8],
    [0.5, -0.1, 0.65],
    [1.15, 0.15, 0.45],
  ] as const) {
    ctx.moveTo(x + dx * size + r * size, y + dy * size);
    ctx.arc(x + dx * size, y + dy * size, r * size, 0, TAU);
  }
  ctx.fill();
  ctx.restore();
}

const balloons: Motif = {
  fits: ['birthday'],
  text: { x: MIDDLE, y: 745, w: 840, h: 540 },
  palettes: [
    {
      paper: ['#bfe6ff', '#fff3ea', '#ffd9d9'],
      parts: ['#ff5a7a', '#ffb52e', '#2fb7a8', '#5b7cfa', '#b06af0'],
      ink: '#28324d',
      accent: '#c42d53',
    },
    {
      paper: ['#ffd9c7', '#ffeedd', '#fff8ee'],
      parts: ['#d95f43', '#e9a23b', '#8c3f5d', '#f08a6c', '#5d7f6d'],
      ink: '#4b2a2a',
      accent: '#a63a2b',
    },
    {
      paper: ['#141c3f', '#3a2c6b', '#a14f86'],
      parts: ['#ff7aa8', '#ffd166', '#69d2e7', '#b28dff', '#ff9e6d'],
      ink: '#ffffff',
      accent: '#ffe08a',
    },
  ],
  paint(ctx, { paper, parts }) {
    sky(ctx, paper);
    cloud(ctx, 140, 520, 90, '#ffffff');
    cloud(ctx, 960, 210, 80, '#ffffff');
    cloud(ctx, 900, 1240, 120, '#ffffff');
    cloud(ctx, 110, 1180, 90, '#ffffff');
    const knot = [MIDDLE, 690] as const;
    const list = [
      [300, 250, 112, 2],
      [785, 240, 116, 3],
      [430, 160, 112, 4],
      [655, 150, 114, 1],
      [215, 400, 88, 1],
      [870, 400, 90, 0],
      [400, 365, 116, 0],
      [690, 360, 118, 2],
      [545, 290, 128, 3],
    ] as const;
    ctx.lineWidth = 2.5;
    for (const [x, y, r, color] of list) {
      ctx.strokeStyle = `${parts[color]}aa`;
      ctx.beginPath();
      ctx.moveTo(x, y + r * 1.2);
      ctx.quadraticCurveTo(x + (knot[0] - x) * 0.25, knot[1] - 90, ...knot);
      ctx.stroke();
    }
    for (const [x, y, r, part] of list) {
      const color = parts[part]!;
      at(ctx, x, y, (x - MIDDLE) / 1500, () => {
        ctx.fillStyle = color;
        polygon(ctx, [
          [0, r * 1.12],
          [-r * 0.13, r * 1.32],
          [r * 0.13, r * 1.32],
        ]);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, r * 1.2);
        ctx.bezierCurveTo(-r * 0.6, r * 0.95, -r, r * 0.4, -r, -r * 0.08);
        ctx.bezierCurveTo(-r, -r * 0.7, -r * 0.55, -r * 1.08, 0, -r * 1.08);
        ctx.bezierCurveTo(r * 0.55, -r * 1.08, r, -r * 0.7, r, -r * 0.08);
        ctx.bezierCurveTo(r, r * 0.4, r * 0.6, r * 0.95, 0, r * 1.2);
        ctx.fill();
        const shade = ctx.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.1, 0, 0, r * 1.3);
        shade.addColorStop(0, '#ffffff88');
        shade.addColorStop(0.45, '#ffffff00');
        shade.addColorStop(1, '#00000038');
        ctx.fillStyle = shade;
        ctx.fill();
        ctx.fillStyle = '#ffffff99';
        ctx.beginPath();
        ctx.ellipse(-r * 0.45, -r * 0.5, r * 0.11, r * 0.24, 0.55, 0, TAU);
        ctx.fill();
      });
    }
    // A bow where the strings meet.
    ctx.fillStyle = parts[0]!;
    for (const side of [-1, 1]) {
      at(ctx, ...knot, side * 1.25, () => leaf(ctx, 52, 24, parts[0]!));
      at(ctx, ...knot, side * 2.6, () => leaf(ctx, 58, 12, parts[0]!));
    }
    disc(ctx, ...knot, 9, parts[0]!);
  },
};

const garden: Motif = {
  fits: ['anniversary', 'birthday', 'nowruz'],
  text: { x: MIDDLE, y: 350, w: 640, h: 650 },
  palettes: [
    {
      paper: ['#fffaf3', '#fdeee6'],
      parts: ['#e8788a', '#f7b7b2', '#f2b84b', '#5e8c6a', '#9dbf9e', '#c94f6d'],
      ink: '#3d3a35',
      accent: '#b03a58',
    },
    {
      paper: ['#12312b', '#1c4a3f'],
      parts: ['#f3d9c1', '#fff6ea', '#e2a93b', '#5f9f7c', '#86bf98', '#e98e73'],
      ink: '#fdf5e8',
      accent: '#f3c27a',
    },
    {
      paper: ['#f3f1ff', '#e6ecff'],
      parts: ['#7c6fd6', '#b9b2f2', '#ffcf5c', '#4b7a8c', '#92b9c2', '#d077b8'],
      ink: '#2c2a4a',
      accent: '#5b45b8',
    },
  ],
  paint(ctx, { paper, parts }) {
    const [petal, light, heart, green, pale, other] = parts as [
      string,
      string,
      string,
      string,
      string,
      string,
    ];
    sky(ctx, paper);
    const corner = () => {
      const random = randomFrom(5);
      for (let i = 0; i < 30; i += 1) {
        // Twigs that reach along both edges.
        const along = i % 2 === 0;
        const far = between(random, 60, 610);
        const x = along ? far : between(random, 0, 150 - far * 0.12);
        const y = along ? between(random, 0, 150 - far * 0.12) : far;
        const angle = along ? between(random, 1.2, 2.5) : between(random, 2.2, 3.6);
        at(ctx, x, y, angle, () => {
          const length = between(random, 80, 150);
          leaf(ctx, length, length * 0.24, i % 3 === 0 ? pale : green);
          ctx.strokeStyle = `${paper[0]}88`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -length * 0.85);
          ctx.stroke();
        });
      }
      const warm = { outer: petal, inner: light, heart };
      const cool = { outer: other, inner: petal, heart };
      const bright = { outer: light, inner: petal, heart };
      flower(ctx, [420, 60, 74], bright, 7, 0.4);
      flower(ctx, [62, 440, 78], bright, 7, 0.1);
      flower(ctx, [570, 38, 50], cool, 6, 0.2);
      flower(ctx, [40, 585, 52], cool, 6, 0.6);
      flower(ctx, [285, 92, 104], cool, 9, 0.3);
      flower(ctx, [92, 285, 108], cool, 9, 0.7);
      flower(ctx, [138, 128, 158], warm, 10, 0.15);
      for (const [x, y] of [
        [340, 215],
        [215, 345],
        [505, 130],
        [130, 520],
        [255, 250],
      ] as const) {
        disc(ctx, x, y, 11, heart);
        disc(ctx, x + 22, y + 14, 7, petal);
      }
    };
    corner();
    at(ctx, WIDTH, HEIGHT, Math.PI, corner);
  },
};

const rings: Motif = {
  fits: ['anniversary'],
  text: { x: MIDDLE, y: 640, w: 820, h: 620 },
  palettes: [
    {
      paper: ['#4a0d24', '#7d1a3a'],
      parts: ['#f0c675', '#fff0cf', '#b9822e'],
      ink: '#fff4e4',
      accent: '#f5cf86',
    },
    {
      paper: ['#0d1b2f', '#1d3b56'],
      parts: ['#dfe6ee', '#ffffff', '#8fa3b8'],
      ink: '#f3f7fb',
      accent: '#b9d7f2',
    },
    {
      paper: ['#fff5ef', '#f9ddd3'],
      parts: ['#d99058', '#f6c79c', '#a35f2d'],
      ink: '#4d2a2a',
      accent: '#a3482f',
    },
  ],
  paint(ctx, { paper, parts }) {
    const [gold, light, dark] = parts as [string, string, string];
    const random = randomFrom(23);
    sky(ctx, paper);
    glow(ctx, MIDDLE, 370, 520, gold, 0.28);
    const ring = (x: number, from: number, to: number) => {
      const metal = ctx.createLinearGradient(x - 170, 200, x + 170, 540);
      [dark, gold, light, gold, dark, light].forEach((c, i) => metal.addColorStop(i / 5, c));
      ctx.strokeStyle = metal;
      ctx.lineWidth = 30;
      ctx.beginPath();
      ctx.arc(x, 370, 172, from, to);
      ctx.stroke();
      ctx.strokeStyle = `${light}cc`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, 370, 181, from, to);
      ctx.stroke();
    };
    ring(MIDDLE - 105, 0, TAU);
    ring(MIDDLE + 105, 0, TAU);
    // The first ring lies over the second one at the lower crossing.
    ring(MIDDLE - 105, 0.45, 1.35);
    for (let i = 0; i < 70; i += 1) {
      const angle = random() * TAU;
      const far = between(random, 300, 620);
      const [x, y] = [MIDDLE + Math.cos(angle) * far, 370 + Math.sin(angle) * far * 0.72];
      if (y > 640 && Math.abs(x - MIDDLE) < 420) continue;
      const size = between(random, 4, 24);
      if (size > 14) sparkle(ctx, x, y, size, light);
      else disc(ctx, x, y, size / 4, gold);
    }
    ctx.strokeStyle = `${gold}99`;
    ctx.lineWidth = 3;
    ctx.strokeRect(44, 44, WIDTH - 88, HEIGHT - 88);
  },
};

const spring: Motif = {
  fits: ['nowruz'],
  text: { x: MIDDLE, y: 130, w: 840, h: 610 },
  palettes: [
    {
      paper: ['#e9f7ff', '#fdfbe9', '#fff2cf'],
      parts: ['#4fa354', '#2f7f45', '#d8344f', '#7a5bd0', '#f7a8c4', '#ffd257'],
      ink: '#1f3b35',
      accent: '#1f7a45',
    },
    {
      paper: ['#ffe3ea', '#fff1ec', '#fffbe9'],
      parts: ['#74b35b', '#3f8a4f', '#e0457b', '#f0803c', '#c08be8', '#ffffff'],
      ink: '#4a2440',
      accent: '#c02c67',
    },
    {
      paper: ['#0c3b47', '#14605d', '#2f8f6f'],
      parts: ['#8fdc7c', '#4fb06a', '#ff6b6b', '#ffd166', '#f7b2e0', '#fff3bf'],
      ink: '#f4fff7',
      accent: '#ffe08a',
    },
  ],
  paint(ctx, { paper, parts }) {
    const [blade, deep, red, violet, pink, sun] = parts as [
      string,
      string,
      string,
      string,
      string,
      string,
    ];
    const random = randomFrom(31);
    sky(ctx, paper);
    glow(ctx, MIDDLE, 900, 620, sun, 0.75);
    const ground = 1180;
    const stem = (x: number, top: number, lean: number) => {
      ctx.strokeStyle = deep;
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, ground);
      ctx.quadraticCurveTo(x, (ground + top) / 2, x + lean, top);
      ctx.stroke();
      for (const side of [-1, 1]) {
        at(ctx, x, ground, side * 0.3, () => leaf(ctx, (ground - top) * 0.72, 26, deep));
      }
    };
    const tulip = (x: number, top: number, lean: number, color: string) => {
      stem(x, top, lean);
      at(ctx, x + lean, top + 14, lean / 160, () => {
        for (const [angle, shade] of [
          [-0.36, '00000022'],
          [0.36, '00000022'],
          [0, 'ffffff22'],
        ] as const) {
          ctx.save();
          ctx.rotate(angle);
          leaf(ctx, 128, 44, color);
          leaf(ctx, 128, 44, `#${shade}`);
          ctx.restore();
        }
      });
    };
    const hyacinth = (x: number, top: number, lean: number, color: string) => {
      stem(x, top, lean);
      const rows = 11;
      for (let row = 0; row < rows; row += 1) {
        const width = Math.sin(((row + 1.5) / (rows + 1.5)) * Math.PI) * 46 + 12;
        for (let i = -2; i <= 2; i += 1) {
          const cx = x + lean + (i / 2) * width + (row % 2) * 7;
          const cy = top - 90 + row * 20 + Math.abs(i) * 5;
          flower(
            ctx,
            [cx, cy, 21],
            { outer: color, inner: '#ffffff66', heart: `${color}` },
            6,
            random() * 2,
          );
        }
      }
    };
    tulip(150, 860, -18, red);
    tulip(930, 850, 22, red);
    hyacinth(285, 905, -8, violet);
    hyacinth(800, 900, 10, pink);
    tulip(395, 940, -6, pink);
    tulip(690, 945, 8, violet);
    // Sprouted wheat, tied with a ribbon.
    for (let i = 0; i < 520; i += 1) {
      const x = between(random, 0, WIDTH);
      const middle = 1 - Math.min(1, Math.abs(x - MIDDLE) / 560) ** 2;
      const length = between(random, 90, 150) + middle * 150;
      at(ctx, x, ground + 40, (x - MIDDLE) / 2600 + between(random, -0.13, 0.13), () =>
        leaf(ctx, length, 7, pick(random, [blade, deep, blade])),
      );
    }
    ctx.fillStyle = red;
    ctx.fillRect(0, ground, WIDTH, 62);
    ctx.fillStyle = '#ffffff44';
    ctx.fillRect(0, ground + 8, WIDTH, 5);
    ctx.fillRect(0, ground + 49, WIDTH, 5);
    ctx.fillStyle = deep;
    ctx.fillRect(0, ground + 62, WIDTH, HEIGHT);
    for (const side of [-1, 1]) {
      at(ctx, MIDDLE, ground + 31, side * 1.3, () => leaf(ctx, 170, 62, red));
      at(ctx, MIDDLE, ground + 31, side * 1.3, () => leaf(ctx, 120, 30, '#00000022'));
      at(ctx, MIDDLE, ground + 31, side * 2.55, () => leaf(ctx, 150, 26, red));
    }
    disc(ctx, MIDDLE, ground + 31, 27, red);
    disc(ctx, MIDDLE - 6, ground + 24, 9, '#ffffff44');
  },
};

const tiles: Motif = {
  fits: ['nowruz', 'anniversary', 'birthday', 'yalda'],
  text: { x: MIDDLE, y: 390, w: 620, h: 700 },
  palettes: [
    {
      paper: ['#0d5c7d', '#0b7f8c'],
      parts: ['#0e3f73', '#f6efe0', '#e7b44c', '#18a0a0', '#fdf8ec'],
      ink: '#123a56',
      accent: '#0b6f7a',
    },
    {
      paper: ['#8f2f1f', '#b5492a'],
      parts: ['#5d1c1c', '#f8ead2', '#eab04a', '#d9743f', '#fff8ea'],
      ink: '#4c1c18',
      accent: '#a23a20',
    },
    {
      paper: ['#121a3a', '#23306b'],
      parts: ['#0b1130', '#d9b45f', '#f1d999', '#3a4d9b', '#0f1734'],
      ink: '#f5ead0',
      accent: '#e8c777',
    },
  ],
  paint(ctx, { paper, parts }) {
    const [dark, line, gold, field, panel] = parts as [string, string, string, string, string];
    sky(ctx, paper);
    const pitch = WIDTH / 6;
    const r = pitch * 0.541;
    for (let row = 0; row <= 8; row += 1) {
      for (let column = 0; column <= 6; column += 1) {
        const [x, y] = [column * pitch, row * pitch - pitch * 0.12];
        ctx.lineJoin = 'round';
        star8(ctx, x, y, r);
        ctx.fillStyle = dark;
        ctx.fill();
        ctx.strokeStyle = line;
        ctx.lineWidth = 6;
        ctx.stroke();
        star8(ctx, x, y, r * 0.66, TAU / 16);
        ctx.fillStyle = field;
        ctx.fill();
        for (let i = 0; i < 8; i += 1) {
          at(ctx, x, y, (i / 8) * TAU, () => leaf(ctx, r * 0.55, r * 0.13, gold));
        }
        disc(ctx, x, y, r * 0.13, line);
        // The cross between four stars.
        const [cx, cy] = [x + pitch / 2, y + pitch / 2];
        for (let i = 0; i < 4; i += 1) {
          at(ctx, cx, cy, (i / 4) * TAU, () => leaf(ctx, pitch * 0.36, pitch * 0.07, line));
        }
        disc(ctx, cx, cy, pitch * 0.055, gold);
      }
    }
    // A pointed arch, as over the door of a mosque or a caravanserai.
    const arch = (inset: number) => {
      const [left, right] = [150 + inset, WIDTH - 150 - inset];
      ctx.beginPath();
      ctx.moveTo(left, 1190 - inset);
      ctx.lineTo(left, 470);
      ctx.bezierCurveTo(
        left,
        300 + inset * 0.4,
        MIDDLE - 190,
        235 + inset,
        MIDDLE,
        130 + inset * 1.25,
      );
      ctx.bezierCurveTo(MIDDLE + 190, 235 + inset, right, 300 + inset * 0.4, right, 470);
      ctx.lineTo(right, 1190 - inset);
      ctx.closePath();
    };
    ctx.save();
    ctx.shadowColor = '#00000066';
    ctx.shadowBlur = 50;
    arch(0);
    ctx.fillStyle = dark;
    ctx.fill();
    ctx.restore();
    arch(14);
    ctx.fillStyle = gold;
    ctx.fill();
    arch(22);
    ctx.fillStyle = panel;
    ctx.fill();
    arch(40);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.stroke();
    for (let i = 0; i < 5; i += 1) {
      at(ctx, MIDDLE, 330, (i - 2) * 0.62, () => leaf(ctx, 78 - Math.abs(i - 2) * 9, 17, gold));
    }
    disc(ctx, MIDDLE, 334, 13, field);
  },
};

/** A whole pomegranate, with its crown. */
function pomegranate(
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

function cutPomegranate(ctx: Context, x: number, y: number, r: number, colors: string[]): void {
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

const pomegranates: Motif = {
  fits: ['yalda'],
  text: { x: MIDDLE, y: 120, w: 860, h: 610 },
  palettes: [
    {
      paper: ['#2b0716', '#5b0f27'],
      parts: ['#d42a3f', '#7d0d22', '#ff8d7a', '#c9102f', '#ff9aa2', '#5f8f5a'],
      ink: '#fff1e4',
      accent: '#ffc46b',
    },
    {
      paper: ['#fff3e2', '#ffdcc2'],
      parts: ['#d6323f', '#8f1226', '#ff9e86', '#d11a36', '#ff9aa2', '#5c8a52'],
      ink: '#4a1420',
      accent: '#b01a33',
    },
    {
      paper: ['#0f2b2a', '#1a4a44'],
      parts: ['#e2483f', '#8a1a22', '#ffb08c', '#d3192f', '#ffa8a8', '#79b27a'],
      ink: '#fdf3df',
      accent: '#ffcf7a',
    },
  ],
  paint(ctx, { paper, parts }) {
    const [skin, shade, shine, seed, seedLight, green] = parts as [
      string,
      string,
      string,
      string,
      string,
      string,
    ];
    sky(ctx, paper);
    glow(ctx, MIDDLE, 1130, 700, '#ff9a3c', 0.35);
    for (const [x, y, angle] of [
      [170, 960, -0.9],
      [215, 915, -0.4],
      [905, 940, 0.9],
      [860, 905, 0.35],
      [350, 900, -0.2],
      [735, 890, 0.2],
      [60, 1010, -1.3],
      [1020, 1000, 1.3],
    ] as const) {
      at(ctx, x, y + 40, angle, () => leaf(ctx, 170, 34, green));
    }
    const whole = [skin, shade, shine];
    const cut = [skin, shade, seed, seedLight];
    pomegranate(ctx, 150, 1130, 170, -0.4, whole);
    pomegranate(ctx, 945, 1120, 178, 0.35, whole);
    pomegranate(ctx, 385, 1050, 120, -0.1, whole);
    pomegranate(ctx, 715, 1040, 112, 0.2, whole);
    cutPomegranate(ctx, MIDDLE, 1200, 232, cut);
    cutPomegranate(ctx, 235, 1305, 130, cut);
    cutPomegranate(ctx, 865, 1310, 136, cut);
  },
};

function cypress(ctx: Context, x: number, y: number, height: number, color: string): void {
  at(ctx, x, y, 0, () => {
    leaf(ctx, height, height * 0.17, color);
    ctx.fillRect(-height * 0.02, -height * 0.1, height * 0.04, height * 0.16);
  });
}

const night: Motif = {
  fits: ['yalda', 'anniversary'],
  text: { x: MIDDLE, y: 400, w: 860, h: 600 },
  palettes: [
    {
      paper: ['#070d26', '#1a2560', '#5a3f86'],
      parts: ['#fff3c9', '#0b1231', '#141d4a', '#ffbe55'],
      ink: '#ffffff',
      accent: '#ffe39a',
    },
    {
      paper: ['#0a2231', '#115063', '#2f8d8c'],
      parts: ['#fdf6dc', '#06202b', '#0b3643', '#ffca6b'],
      ink: '#f6fffd',
      accent: '#ffe5a3',
    },
    {
      paper: ['#2a0f2f', '#7a2a55', '#c9583f'],
      parts: ['#ffeecb', '#24102b', '#44183f', '#ffd06b'],
      ink: '#fff6ec',
      accent: '#ffe0a0',
    },
  ],
  paint(ctx, { paper, parts }) {
    const [moon, near, far, light] = parts as [string, string, string, string];
    const random = randomFrom(41);
    sky(ctx, paper);
    for (let i = 0; i < 260; i += 1) {
      const y = random() ** 1.5 * 1000;
      ctx.globalAlpha = between(random, 0.25, 0.95);
      disc(ctx, random() * WIDTH, y, between(random, 0.8, 3), moon);
    }
    ctx.globalAlpha = 1;
    for (const [x, y, r] of [
      [150, 170, 26],
      [330, 90, 16],
      [90, 430, 15],
      [980, 520, 18],
      [560, 210, 14],
    ] as const) {
      sparkle(ctx, x, y, r, moon);
    }
    glow(ctx, 835, 220, 300, moon, 0.4);
    // The crescent is a disc without another disc, so the sky stays visible.
    ctx.fillStyle = moon;
    ctx.beginPath();
    ctx.arc(835, 220, 112, 0.35, Math.PI + 1.25);
    ctx.arc(872, 186, 96, Math.PI + 1.0, 0.62, true);
    ctx.fill();
    const hill = (y: number, height: number, shift: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, HEIGHT);
      for (let x = 0; x <= WIDTH; x += 20) {
        ctx.lineTo(x, y - Math.sin(x / 210 + shift) * height - Math.sin(x / 90 + shift) * 12);
      }
      ctx.lineTo(WIDTH, HEIGHT);
      ctx.fill();
    };
    hill(1130, 62, 0.6, far);
    for (const [x, y, h] of [
      [90, 1130, 190],
      [165, 1140, 140],
      [935, 1160, 210],
      [1010, 1150, 150],
      [860, 1170, 130],
    ] as const) {
      cypress(ctx, x, y + 20, h, near);
    }
    hill(1235, 34, 2.4, near);
    // A village, where nobody sleeps in the longest night.
    for (const [x, y, w, h] of [
      [330, 1165, 110, 84],
      [430, 1140, 92, 110],
      [540, 1172, 130, 80],
      [655, 1150, 88, 104],
    ] as const) {
      ctx.fillStyle = near;
      ctx.fillRect(x, y, w, h + 60);
      ctx.beginPath();
      ctx.arc(x + w / 2, y, w * 0.36, Math.PI, 0);
      ctx.fill();
      glow(ctx, x + w / 2, y + h * 0.55, 90, light, 0.4);
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.roundRect(x + w / 2 - 13, y + h * 0.32, 26, 40, [13, 13, 2, 2]);
      ctx.fill();
    }
  },
};

export const MOTIFS = {
  confetti,
  balloons,
  garden,
  rings,
  spring,
  tiles,
  pomegranates,
  night,
} satisfies Record<string, Motif>;
export type MotifId = keyof typeof MOTIFS;
export const MOTIF_IDS = Object.keys(MOTIFS) as MotifId[];

/** All motifs, those that suit the occasion best first. */
export const motifsFor = (occasion: Occasion): readonly MotifId[] => {
  const rank = (id: MotifId) => {
    const place = (MOTIFS[id].fits as readonly Occasion[]).indexOf(occasion);
    return place < 0 ? 9 : place;
  };
  return [...MOTIF_IDS].sort((a, b) => rank(a) - rank(b));
};
