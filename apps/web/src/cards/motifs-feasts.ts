/** Motifs for religious days and for feasts around the world. */
import {
  at,
  between,
  disc,
  flower,
  glow,
  HEIGHT,
  hills,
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
  type Random,
} from './draw';
import { MIDDLE, type Motif } from './motif';

type Four = [string, string, string, string];
type Five = [string, string, string, string, string];

function stars(ctx: Context, random: Random, count: number, below: number, color: string): void {
  for (let i = 0; i < count; i += 1) {
    ctx.globalAlpha = between(random, 0.25, 0.95);
    disc(ctx, random() * WIDTH, random() ** 1.3 * below, between(random, 0.8, 3), color);
  }
  ctx.globalAlpha = 1;
}

/** The disc without another disc, so what lies behind stays visible. */
function crescent(ctx: Context, x: number, y: number, r: number, turn: number, color: string) {
  at(ctx, x, y, turn, () => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0.35, Math.PI + 1.25);
    ctx.arc(r * 0.33, -r * 0.3, r * 0.86, Math.PI + 1, 0.62, true);
    ctx.fill();
  });
}

export const mosque: Motif = {
  styles: ['religious'],
  fits: ['fitr', 'mawlid', 'adha', 'ghadir', 'mahdi', 'ramadan'],
  text: { x: MIDDLE, y: 100, w: 620, h: 460 },
  palettes: [
    {
      paper: ['#0b1c3f', '#18386b', '#3a5f92'],
      parts: ['#2aa3a8', '#6fd3cc', '#e6bd5f', '#0a1630', '#fdf3d0'],
      ink: '#ffffff',
      accent: '#ffe08f',
    },
    {
      paper: ['#d5eef2', '#ecf6f1', '#fdf3dc'],
      parts: ['#17848c', '#4bb7b4', '#c9962f', '#2f5f6b', '#fff6d8'],
      ink: '#17404a',
      accent: '#0f6a72',
    },
    {
      paper: ['#0d3a30', '#1a5a47', '#4d8466'],
      parts: ['#23936a', '#7cd0a0', '#e9c364', '#08261f', '#fff4cf'],
      ink: '#fbfff8',
      accent: '#ffe396',
    },
  ],
  paint(ctx, { paper, parts }) {
    const [tile, light, gold, dark, moon] = parts as Five;
    const random = randomFrom(14);
    sky(ctx, paper);
    stars(ctx, random, 150, 760, moon);
    glow(ctx, 925, 170, 220, moon, 0.45);
    crescent(ctx, 925, 175, 72, 0, moon);
    glow(ctx, MIDDLE, 960, 560, moon, 0.35);
    const ground = 1230;
    const wall = (x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = dark;
      ctx.fillRect(x, y, w, h);
    };
    // Small patterns in rows, as on glazed bricks
    const bands = (x: number, y: number, w: number, rows: number, size: number) => {
      for (let row = 0; row < rows; row += 1) {
        for (let i = 0; i * size < w; i += 1) {
          ctx.fillStyle = (i + row) % 2 === 0 ? tile : light;
          polygon(ctx, [
            [x + i * size, y + (row + 0.5) * size],
            [x + (i + 0.5) * size, y + row * size],
            [x + (i + 1) * size, y + (row + 0.5) * size],
            [x + (i + 0.5) * size, y + (row + 1) * size],
          ]);
          ctx.fill();
        }
      }
    };
    const arch = (x: number, y: number, w: number, h: number) => {
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y);
      ctx.lineTo(x - w / 2, y - h * 0.55);
      ctx.bezierCurveTo(x - w / 2, y - h * 0.8, x - w * 0.2, y - h * 0.9, x, y - h);
      ctx.bezierCurveTo(x + w * 0.2, y - h * 0.9, x + w / 2, y - h * 0.8, x + w / 2, y - h * 0.55);
      ctx.lineTo(x + w / 2, y);
      ctx.closePath();
    };
    const dome = (x: number, y: number, r: number) => {
      const fill = ctx.createLinearGradient(x - r, 0, x + r, 0);
      fill.addColorStop(0, tile);
      fill.addColorStop(0.35, light);
      fill.addColorStop(1, tile);
      wall(x - r * 0.8, y - r * 0.05, r * 1.6, r * 0.5);
      bands(x - r * 0.8, y + r * 0.08, r * 1.6 - 1, 2, r * 0.1);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.82, y);
      ctx.bezierCurveTo(x - r * 1.18, y - r * 0.55, x - r * 0.75, y - r * 1.15, x, y - r * 1.62);
      ctx.bezierCurveTo(x + r * 0.75, y - r * 1.15, x + r * 1.18, y - r * 0.55, x + r * 0.82, y);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = gold;
      ctx.lineWidth = r * 0.022;
      for (let i = -3; i <= 3; i += 1) {
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(x + i * r * 0.28, y);
          ctx.bezierCurveTo(
            x + (i + side * 1.2) * r * 0.42,
            y - r * 0.6,
            x + (i - side) * r * 0.3,
            y - r * 1.1,
            x,
            y - r * 1.62,
          );
          ctx.stroke();
        }
      }
      ctx.restore();
      ctx.fillStyle = gold;
      ctx.fillRect(x - r * 0.02, y - r * 1.95, r * 0.04, r * 0.36);
      disc(ctx, x, y - r * 1.72, r * 0.055, gold);
      crescent(ctx, x, y - r * 2.02, r * 0.095, -0.6, gold);
    };
    const minaret = (x: number, w: number, top: number) => {
      wall(x - w / 2, top, w, ground - top);
      for (let y = top + 40; y < ground - 60; y += 118) bands(x - w / 2, y, w - 1, 3, w / 5);
      wall(x - w * 0.85, top - 8, w * 1.7, 22);
      ctx.fillStyle = gold;
      ctx.fillRect(x - w * 0.85, top - 14, w * 1.7, 6);
      wall(x - w * 0.34, top - 92, w * 0.68, 82);
      arch(x, top - 18, w * 0.4, 58);
      ctx.fillStyle = moon;
      ctx.fill();
      ctx.fillStyle = tile;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.46, top - 90);
      ctx.quadraticCurveTo(x - w * 0.42, top - 132, x, top - 172);
      ctx.quadraticCurveTo(x + w * 0.42, top - 132, x + w * 0.46, top - 90);
      ctx.fill();
      ctx.fillStyle = gold;
      ctx.fillRect(x - 2, top - 206, 4, 38);
    };
    dome(268, 1010, 88);
    dome(812, 1010, 88);
    dome(MIDDLE, 930, 168);
    minaret(120, 62, 800);
    minaret(960, 62, 800);
    wall(180, 1050, 720, 200);
    for (const x of [262, 352, 728, 818]) {
      arch(x, ground, 62, 130);
      ctx.fillStyle = `${moon}dd`;
      ctx.fill();
    }
    wall(MIDDLE - 130, 990, 260, 250);
    bands(MIDDLE - 130, 996, 259, 2, 26);
    for (const [w, h, color] of [
      [176, 178, gold],
      [162, 166, tile],
      [128, 142, moon],
    ] as const) {
      arch(MIDDLE, ground, w, h);
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.fillStyle = dark;
    ctx.fillRect(0, ground, WIDTH, HEIGHT);
    // A basin of water in the court
    ctx.fillStyle = `${light}88`;
    ctx.beginPath();
    ctx.ellipse(MIDDLE, 1295, 300, 30, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = `${moon}99`;
    ctx.beginPath();
    ctx.ellipse(MIDDLE, 1292, 90, 9, 0, 0, TAU);
    ctx.fill();
  },
};

export const lanterns: Motif = {
  styles: ['religious'],
  fits: ['ramadan', 'mahdi', 'fitr', 'mawlid', 'ghadir', 'adha'],
  text: { x: MIDDLE, y: 660, w: 800, h: 590 },
  palettes: [
    {
      paper: ['#1c1147', '#35206e', '#5a3488'],
      parts: ['#f3c25b', '#fff0b8', '#a9762a', '#ff8d5c', '#8c6bd0'],
      ink: '#ffffff',
      accent: '#ffdc85',
    },
    {
      paper: ['#053b3d', '#0b5452', '#1d716a'],
      parts: ['#ecc468', '#fff3c4', '#9c7a30', '#ff9d6b', '#4fa598'],
      ink: '#f8fffb',
      accent: '#ffe08e',
    },
    {
      paper: ['#fff6e4', '#fdead0', '#f9dcc0'],
      parts: ['#b9812c', '#ffe9a8', '#7a5220', '#d9643a', '#d9a986'],
      ink: '#3f2b45',
      accent: '#96420f',
    },
  ],
  paint(ctx, { paper, parts }) {
    const [gold, light, dark, warm, shade] = parts as Five;
    const random = randomFrom(33);
    sky(ctx, paper);
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = shade;
    ctx.lineWidth = 2.5;
    for (let row = 0; row < 11; row += 1) {
      for (let column = 0; column < 9; column += 1) {
        star8(ctx, column * 135, row * 135, 66);
        ctx.stroke();
      }
    }
    ctx.restore();
    stars(ctx, random, 60, 650, light);
    const lantern = (x: number, top: number, size: number) => {
      ctx.strokeStyle = gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, top);
      ctx.stroke();
      glow(ctx, x, top + size * 1.05, size * 1.9, warm, 0.5);
      at(ctx, x, top, 0, () => {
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
      });
    };
    lantern(130, 130, 118);
    lantern(330, 40, 148);
    lantern(945, 170, 126);
    lantern(750, 50, 108);
    glow(ctx, 545, 300, 220, light, 0.35);
    crescent(ctx, 545, 300, 88, -0.2, gold);
    for (const [x, y, r] of [
      [610, 210, 18],
      [450, 420, 14],
      [850, 420, 16],
      [240, 480, 14],
      [650, 470, 12],
    ] as const) {
      sparkle(ctx, x, y, r, light);
    }
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 9; i += 1) {
      ctx.moveTo(i * 135 - 67, 1310);
      ctx.quadraticCurveTo(i * 135 - 50, 1270, i * 135, 1250);
      ctx.quadraticCurveTo(i * 135 + 50, 1270, i * 135 + 68, 1310);
    }
    ctx.stroke();
    ctx.fillStyle = gold;
    ctx.fillRect(0, 1310, WIDTH, 5);
  },
};

export const candle: Motif = {
  styles: ['religious', 'nature'],
  fits: ['condolence', 'christmas', 'yalda', 'ghadir'],
  text: { x: MIDDLE, y: 120, w: 840, h: 540 },
  palettes: [
    {
      paper: ['#15181f', '#22272f', '#2f353c'],
      parts: ['#f3ead8', '#ffc86b', '#ffffff', '#5d7567'],
      ink: '#f2f0ea',
      accent: '#e8d3a4',
    },
    {
      paper: ['#f3f2ee', '#e9e8e2', '#dcdcd4'],
      parts: ['#fffaf0', '#f2a93f', '#ffffff', '#6f8574'],
      ink: '#2c3034',
      accent: '#5d4a2c',
    },
    {
      paper: ['#17263a', '#22374d', '#38506a'],
      parts: ['#f5ecdc', '#ffcd78', '#ffffff', '#6d8f86'],
      ink: '#f5f8fb',
      accent: '#f3d9a0',
    },
  ],
  paint(ctx, { paper, parts }) {
    const [wax, flame, petal, green] = parts as Four;
    sky(ctx, paper);
    const candleAt = (x: number, top: number, w: number) => {
      glow(ctx, x, top - 60, 330, flame, 0.42);
      const fill = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
      fill.addColorStop(0, '#00000033');
      fill.addColorStop(0.4, '#ffffff00');
      fill.addColorStop(1, '#00000044');
      const melted = ctx.createLinearGradient(0, top, 0, top + 170);
      melted.addColorStop(0, flame);
      melted.addColorStop(1, wax);
      for (const color of [melted, fill]) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x - w / 2, HEIGHT);
        ctx.lineTo(x - w / 2, top + 8);
        ctx.quadraticCurveTo(x, top + 26, x + w / 2, top + 4);
        ctx.lineTo(x + w / 2, HEIGHT);
        ctx.fill();
      }
      ctx.strokeStyle = '#3b2a20';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, top + 16);
      ctx.lineTo(x + 2, top - 18);
      ctx.stroke();
      at(ctx, x + 1, top - 6, 0.03, () => {
        leaf(ctx, 128, 34, flame);
        leaf(ctx, 92, 22, '#fff1c4');
        leaf(ctx, 40, 11, '#ffffff');
      });
    };
    candleAt(330, 930, 104);
    candleAt(205, 1050, 88);
    // White lilies
    const lily = (x: number, y: number, r: number, turn: number) => {
      at(ctx, x, y, turn, () => {
        for (let i = 0; i < 6; i += 1) {
          at(ctx, 0, 0, (i / 6) * TAU, () => {
            const color = ctx.createLinearGradient(0, 0, 0, -r);
            color.addColorStop(0, '#dfe6c8');
            color.addColorStop(0.4, petal);
            color.addColorStop(1, '#e9e4ea');
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.bezierCurveTo(-r * 0.36, -r * 0.4, -r * 0.24, -r * 0.8, 0, -r);
            ctx.bezierCurveTo(r * 0.24, -r * 0.8, r * 0.36, -r * 0.4, 0, 0);
            ctx.fill();
            ctx.strokeStyle = '#b9bfae';
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.beginPath();
            ctx.lineTo(0, -r * 0.1);
            ctx.lineTo(0, -r * 0.8);
            ctx.stroke();
          });
        }
        for (let i = 0; i < 6; i += 1) {
          at(ctx, 0, 0, ((i + 0.5) / 6) * TAU, () => {
            ctx.strokeStyle = green;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.lineTo(0, 0);
            ctx.lineTo(0, -r * 0.36);
            ctx.stroke();
            ctx.fillStyle = '#b5692a';
            ctx.fillRect(-7, -r * 0.4, 14, 6);
          });
        }
      });
    };
    ctx.strokeStyle = green;
    ctx.lineWidth = 9;
    for (const [x, y] of [
      [690, 1000],
      [900, 1090],
      [560, 1180],
      [960, 900],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(800, HEIGHT + 40);
      ctx.quadraticCurveTo(790, 1200, x, y);
      ctx.stroke();
    }
    for (const [x, y, angle, length] of [
      [780, 1300, -1.1, 260],
      [790, 1290, 1.2, 280],
      [790, 1220, -0.5, 250],
      [800, 1200, 0.75, 240],
      [780, 1330, -1.5, 330],
    ] as const) {
      at(ctx, x, y, angle, () => leaf(ctx, length, 40, green));
    }
    at(ctx, 960, 905, 0.3, () => {
      leaf(ctx, 110, 36, petal);
      leaf(ctx, 104, 10, '#dfe6c8');
    });
    lily(690, 1010, 150, 0.2);
    lily(910, 1120, 138, 0.7);
    lily(570, 1205, 126, 0.4);
  },
};

export const fireworks: Motif = {
  styles: ['party'],
  fits: ['newyear', 'graduation', 'birthday', 'anniversary', 'fitr'],
  text: { x: MIDDLE, y: 640, w: 840, h: 430 },
  palettes: [
    {
      paper: ['#050a22', '#101a44', '#2a2a63'],
      parts: ['#ffd35c', '#ff5f7e', '#5fd8ff', '#b58cff', '#0a0f29'],
      ink: '#ffffff',
      accent: '#ffe08a',
    },
    {
      paper: ['#1a0826', '#3c1246', '#6b2255'],
      parts: ['#ffb84d', '#ff6fa8', '#ffe9b0', '#ff8a5c', '#14061d'],
      ink: '#fff7f0',
      accent: '#ffd68a',
    },
    {
      paper: ['#04211f', '#0a3a3a', '#155555'],
      parts: ['#f4d06f', '#8be8c8', '#ffffff', '#ff9f7a', '#031715'],
      ink: '#f7fffc',
      accent: '#ffe29a',
    },
  ],
  paint(ctx, { paper, parts }) {
    const city = parts[4]!;
    const random = randomFrom(20);
    sky(ctx, paper);
    stars(ctx, random, 130, 1000, '#ffffff');
    const burst = (x: number, y: number, r: number, color: string, second: string) => {
      glow(ctx, x, y, r * 1.15, color, 0.35);
      ctx.lineCap = 'round';
      const rays = 34;
      for (let i = 0; i < rays; i += 1) {
        const angle = (i / rays) * TAU + between(random, -0.05, 0.05);
        for (const [far, tone, width] of [
          [between(random, 0.86, 1.05), color, 3.4],
          [between(random, 0.5, 0.66), second, 2.6],
        ] as const) {
          const [ex, ey] = [x + Math.cos(angle) * r * far, y + Math.sin(angle) * r * far + r * 0.1];
          const trail = ctx.createLinearGradient(x, y, ex, ey);
          trail.addColorStop(0, `${tone}00`);
          trail.addColorStop(0.5, `${tone}66`);
          trail.addColorStop(1, tone);
          ctx.strokeStyle = trail;
          ctx.lineWidth = width;
          ctx.beginPath();
          ctx.moveTo(x + Math.cos(angle) * r * 0.12, y + Math.sin(angle) * r * 0.12);
          ctx.quadraticCurveTo(
            x + Math.cos(angle) * r * far * 0.6,
            y + Math.sin(angle) * r * far * 0.6 - r * 0.04,
            ex,
            ey,
          );
          ctx.stroke();
          disc(ctx, ex, ey, width * 1.5, '#ffffff');
          disc(ctx, ex, ey, width, tone);
        }
      }
      for (let i = 0; i < 16; i += 1) {
        const angle = random() * TAU;
        const far = r * between(random, 0.7, 1.25);
        sparkle(ctx, x + Math.cos(angle) * far, y + Math.sin(angle) * far, 9, second);
      }
    };
    burst(285, 280, 215, parts[0]!, parts[1]!);
    burst(790, 220, 235, parts[2]!, parts[3]!);
    burst(560, 470, 120, parts[1]!, parts[0]!);
    burst(115, 560, 105, parts[3]!, parts[2]!);
    burst(985, 540, 110, parts[0]!, parts[3]!);
    // The roofs of a town, with a few windows still lit
    ctx.fillStyle = city;
    let x = -20;
    while (x < WIDTH) {
      const [w, h] = [between(random, 60, 120), between(random, 90, 230)];
      ctx.fillStyle = city;
      ctx.fillRect(x, HEIGHT - h, w + 2, h);
      if (random() < 0.4) {
        polygon(ctx, [
          [x, HEIGHT - h],
          [x + w / 2, HEIGHT - h - 46],
          [x + w, HEIGHT - h],
        ]);
        ctx.fill();
      }
      for (let wy = HEIGHT - h + 20; wy < HEIGHT - 20; wy += 30) {
        for (let wx = x + 14; wx < x + w - 16; wx += 24) {
          if (random() > 0.45) continue;
          ctx.fillStyle = `${parts[0]}bb`;
          ctx.fillRect(wx, wy, 10, 14);
        }
      }
      x += w;
    }
  },
};

export const fir: Motif = {
  styles: ['party', 'nature'],
  fits: ['christmas', 'newyear'],
  text: { x: MIDDLE, y: 90, w: 860, h: 400 },
  palettes: [
    {
      paper: ['#0d2340', '#1f4468', '#4d7b9c'],
      parts: ['#1f5c43', '#2f7d58', '#d9333f', '#ffcf5c', '#ffffff'],
      ink: '#ffffff',
      accent: '#ffe08a',
    },
    {
      paper: ['#8d1420', '#a81c28', '#b8323a'],
      parts: ['#17503a', '#24704f', '#f2c14e', '#fff0c2', '#ffffff'],
      ink: '#fff7ea',
      accent: '#ffe08c',
    },
    {
      paper: ['#eef5f8', '#f6f8f6', '#fdf6ec'],
      parts: ['#2f6b55', '#4c8c6f', '#c8323c', '#e2a93b', '#ffffff'],
      ink: '#23413a',
      accent: '#b32530',
    },
  ],
  paint(ctx, { paper, parts }) {
    const [deep, green, red, gold, snow] = parts as Five;
    const random = randomFrom(24);
    sky(ctx, paper);
    glow(ctx, MIDDLE, 860, 560, gold, 0.3);
    hills(ctx, 1090, { height: 34, length: 210 }, '#dbe8f1');
    const small = (x: number, y: number, size: number) => {
      for (let k = 0; k < 4; k += 1) {
        const ty = y - size * k * 0.24;
        const w = size * (0.34 - k * 0.07);
        ctx.fillStyle = deep;
        polygon(ctx, [
          [x - w, ty],
          [x, ty - size * 0.42],
          [x + w, ty],
        ]);
        ctx.fill();
        ctx.fillStyle = snow;
        polygon(ctx, [
          [x - w * 0.45, ty - size * 0.23],
          [x, ty - size * 0.42],
          [x + w * 0.45, ty - size * 0.23],
          [x + w * 0.15, ty - size * 0.2],
          [x - w * 0.12, ty - size * 0.25],
        ]);
        ctx.fill();
      }
    };
    for (const [x, y, size] of [
      [70, 1120, 210],
      [185, 1090, 160],
      [1010, 1110, 230],
      [890, 1080, 165],
      [275, 1080, 110],
      [805, 1072, 110],
    ] as const) {
      small(x, y, size);
    }
    hills(ctx, 1190, { height: 18, length: 260, shift: 2 }, snow);
    // The tree, branch by branch
    ctx.fillStyle = '#5b3a27';
    ctx.fillRect(MIDDLE - 24, 1160, 48, 90);
    const [top, bottom] = [560, 1185];
    for (let row = 0; row < 17; row += 1) {
      const y = bottom - (row / 17) * (bottom - top - 30);
      const reach = 292 * (1 - row / 17.6);
      const count = Math.max(3, Math.round(reach / 14));
      for (let i = 0; i <= count; i += 1) {
        const side = (i / count) * 2 - 1;
        const x = MIDDLE + side * reach * 0.62;
        at(ctx, x, y - (1 - Math.abs(side)) * 24, Math.PI - side * 1.08, () => {
          leaf(ctx, 74 + reach * 0.2, 19, (i + row) % 2 === 0 ? green : deep);
        });
      }
    }
    // Garlands of lights and baubles
    for (let line = 0; line < 5; line += 1) {
      const y = 730 + line * 98;
      const reach = 56 + line * 50;
      for (let i = 0; i <= 8 + line * 3; i += 1) {
        const t = i / (8 + line * 3);
        const x = MIDDLE - reach + t * 2 * reach;
        const ly = y + Math.sin(t * Math.PI) * 26 + (t - 0.5) * 24;
        glow(ctx, x, ly, 19, gold, 0.8);
        disc(ctx, x, ly, 5, '#fff7d6');
      }
    }
    const bauble = (x: number, y: number, r: number, color: string) => {
      const fill = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, 1, x, y, r);
      fill.addColorStop(0, '#ffffff');
      fill.addColorStop(0.3, color);
      fill.addColorStop(1, color);
      ctx.fillStyle = gold;
      ctx.fillRect(x - r * 0.22, y - r * 1.25, r * 0.44, r * 0.4);
      disc(ctx, x, y, r, fill);
    };
    for (const [x, y, r, color] of [
      [505, 800, 17, red],
      [590, 850, 18, gold],
      [450, 905, 21, gold],
      [565, 955, 22, red],
      [650, 965, 19, red],
      [400, 1020, 23, red],
      [510, 1060, 24, gold],
      [640, 1070, 24, gold],
      [710, 1085, 20, red],
      [345, 1130, 22, gold],
      [450, 1160, 24, red],
      [590, 1165, 24, red],
      [745, 1165, 22, gold],
    ] as const) {
      bauble(x, y, r, color);
    }
    glow(ctx, MIDDLE, 560, 130, gold, 0.9);
    ctx.fillStyle = gold;
    polygon(
      ctx,
      Array.from({ length: 10 }, (_, i) => {
        const angle = (i / 10) * TAU - TAU / 4;
        const far = i % 2 === 0 ? 48 : 20;
        return [MIDDLE + Math.cos(angle) * far, 560 + Math.sin(angle) * far] as const;
      }),
    );
    ctx.fill();
    const present = (
      x: number,
      y: number,
      w: number,
      h: number,
      paperColor: string,
      band: string,
    ) => {
      ctx.fillStyle = paperColor;
      ctx.fillRect(x, y - h, w, h);
      ctx.fillStyle = '#00000022';
      ctx.fillRect(x, y - h, w, h * 0.2);
      ctx.fillStyle = band;
      ctx.fillRect(x + w * 0.42, y - h, w * 0.16, h);
      for (const side of [-1, 1]) {
        at(ctx, x + w / 2, y - h, side * 0.95, () => leaf(ctx, w * 0.36, w * 0.17, band));
      }
    };
    present(285, 1272, 122, 92, red, gold);
    present(400, 1290, 88, 66, gold, red);
    present(650, 1280, 136, 80, deep, gold);
    present(775, 1292, 80, 96, red, snow);
    for (let i = 0; i < 190; i += 1) {
      ctx.globalAlpha = between(random, 0.45, 0.95);
      disc(ctx, random() * WIDTH, random() * HEIGHT, between(random, 1.6, 5.5), snow);
    }
    ctx.globalAlpha = 1;
  },
};

export const eggs: Motif = {
  styles: ['party', 'flowers'],
  fits: ['easter'],
  text: { x: MIDDLE, y: 100, w: 860, h: 520 },
  palettes: [
    {
      paper: ['#cdeefa', '#eaf8ef', '#fffbe0'],
      parts: ['#ff8fa3', '#ffd166', '#6ec6ca', '#a88be0', '#5fa84c'],
      ink: '#2b4250',
      accent: '#a8326a',
    },
    {
      paper: ['#fff1e6', '#ffe8ea', '#f9e4f4'],
      parts: ['#e86a8a', '#f7b955', '#79b8a4', '#8d7fd0', '#79a85a'],
      ink: '#4a2f45',
      accent: '#a4305f',
    },
    {
      paper: ['#1c3b3a', '#2b5a50', '#4a7d5f'],
      parts: ['#ff9db0', '#ffd978', '#84d9d6', '#c3a9f5', '#8cc56a'],
      ink: '#fbfff5',
      accent: '#ffe08e',
    },
  ],
  paint(ctx, { paper, parts }) {
    const green = parts[4]!;
    const random = randomFrom(28);
    sky(ctx, paper);
    glow(ctx, MIDDLE, 900, 560, '#fff3b0', 0.55);
    hills(ctx, 1010, { height: 26, length: 220 }, `${green}77`);
    // A hare behind the eggs
    at(ctx, 548, 900, 0, () => {
      const [fur, inner] = ['#fdf6ee', '#f7b9c0'];
      for (const side of [-1, 1]) {
        at(ctx, side * 40, -70, side * 0.16, () => {
          leaf(ctx, 250, 66, fur);
          leaf(ctx, 205, 34, inner);
        });
      }
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.ellipse(0, 150, 142, 170, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 0, 106, 98, 0, 0, TAU);
      ctx.fill();
      for (const side of [-1, 1]) {
        disc(ctx, side * 40, -8, 12, '#3a2b2f');
        disc(ctx, side * 40 + 4, -13, 4, '#ffffff');
        glow(ctx, side * 62, 30, 28, inner, 0.9);
      }
      ctx.fillStyle = '#e88a98';
      polygon(ctx, [
        [-11, 20],
        [11, 20],
        [0, 33],
      ]);
      ctx.fill();
      ctx.strokeStyle = '#8a6a6a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-11, 33, 11, 0, Math.PI * 0.9);
      ctx.moveTo(22, 33);
      ctx.arc(11, 33, 11, 0, Math.PI * 0.9);
      ctx.stroke();
    });
    const grass = (y: number, count: number, size: number) => {
      for (let i = 0; i < count; i += 1) {
        at(ctx, random() * WIDTH, y + between(random, -8, 30), between(random, -0.35, 0.35), () =>
          leaf(ctx, between(random, size * 0.6, size), 9, i % 3 === 0 ? '#ffffff33' : green),
        );
      }
    };
    grass(1130, 220, 90);
    ctx.fillStyle = green;
    ctx.fillRect(0, 1115, WIDTH, HEIGHT);
    const egg = (x: number, y: number, r: number, turn: number, kind: number) => {
      const color = parts[kind % 4]!;
      const [one, two] = [parts[(kind + 1) % 4]!, '#ffffff'];
      at(ctx, x, y, turn, () => {
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.3);
        ctx.bezierCurveTo(r * 0.72, -r * 1.3, r, -r * 0.2, r, r * 0.1);
        ctx.bezierCurveTo(r, r * 0.68, r * 0.55, r, 0, r);
        ctx.bezierCurveTo(-r * 0.55, r, -r, r * 0.68, -r, r * 0.1);
        ctx.bezierCurveTo(-r, -r * 0.2, -r * 0.72, -r * 1.3, 0, -r * 1.3);
        ctx.save();
        ctx.clip();
        ctx.fillStyle = color;
        ctx.fillRect(-r, -r * 1.4, r * 2, r * 2.5);
        if (kind % 3 === 0) {
          for (const [row, tone] of [
            [-0.72, two],
            [0.02, one],
            [0.6, two],
          ] as const) {
            ctx.strokeStyle = tone;
            ctx.lineWidth = r * 0.12;
            ctx.beginPath();
            for (let i = -6; i <= 6; i += 1) {
              ctx.lineTo((i * r) / 5, row * r + (i % 2 === 0 ? 0 : r * 0.2));
            }
            ctx.stroke();
          }
        } else if (kind % 3 === 1) {
          for (let row = -3; row < 3; row += 1) {
            for (let i = -2; i <= 2; i += 1) {
              disc(ctx, (i + (row % 2) / 2) * r * 0.5, row * r * 0.4, r * 0.1, i % 2 ? one : two);
            }
          }
        } else {
          ctx.fillStyle = two;
          ctx.fillRect(-r, -r * 0.42, r * 2, r * 0.72);
          for (let i = -2; i <= 2; i += 1) {
            flower(
              ctx,
              [i * r * 0.46, -r * 0.06, r * 0.24],
              { outer: one, inner: color, heart: '#fff3b0' },
              6,
            );
          }
        }
        const shade = ctx.createRadialGradient(-r * 0.35, -r * 0.6, r * 0.1, 0, 0, r * 1.4);
        shade.addColorStop(0, '#ffffff77');
        shade.addColorStop(0.5, '#ffffff00');
        shade.addColorStop(1, '#00000033');
        ctx.fillStyle = shade;
        ctx.fillRect(-r, -r * 1.4, r * 2, r * 2.5);
        ctx.restore();
      });
    };
    egg(330, 1080, 92, -0.12, 1);
    egg(765, 1075, 94, 0.14, 2);
    egg(170, 1140, 100, -0.25, 0);
    egg(930, 1135, 104, 0.22, 3);
    egg(430, 1170, 110, -0.05, 2);
    egg(660, 1175, 112, 0.1, 4);
    egg(548, 1120, 84, 0, 3);
    grass(1270, 260, 120);
    ctx.fillStyle = green;
    ctx.fillRect(0, 1275, WIDTH, HEIGHT);
    for (let i = 0; i < 24; i += 1) {
      const [x, y] = [((i * 211) % 1060) + 10, between(random, 1225, 1325)];
      flower(ctx, [x, y, 19], { outer: '#ffffff', inner: '#fff3f6', heart: parts[1]! }, 8);
    }
  },
};

export const pumpkins: Motif = {
  styles: ['party'],
  fits: ['halloween'],
  text: { x: MIDDLE, y: 90, w: 700, h: 480 },
  palettes: [
    {
      paper: ['#1c1033', '#43215a', '#7d3a5c'],
      parts: ['#f0842a', '#c4571a', '#ffd257', '#120a20', '#fff0c4'],
      ink: '#fff3e2',
      accent: '#ffb648',
    },
    {
      paper: ['#0c1f2a', '#17414a', '#2f6a61'],
      parts: ['#f28c2e', '#bd561c', '#d8f36a', '#071319', '#f2fbe0'],
      ink: '#f4fff2',
      accent: '#ffc15c',
    },
    {
      paper: ['#ffc27a', '#ffa758', '#f98f47'],
      parts: ['#d95b1a', '#a63c10', '#ffe98a', '#2a1330', '#fff5d6'],
      ink: '#2a1330',
      accent: '#5c1636',
    },
  ],
  paint(ctx, { paper, parts }) {
    const [orange, brown, light, dark, moon] = parts as Five;
    const random = randomFrom(31);
    sky(ctx, paper);
    glow(ctx, 540, 720, 420, moon, 0.5);
    disc(ctx, 540, 720, 200, moon);
    ctx.globalAlpha = 0.12;
    for (const [x, y, r] of [
      [470, 660, 34],
      [600, 770, 46],
      [560, 630, 20],
      [480, 790, 24],
    ] as const) {
      disc(ctx, x, y, r, dark);
    }
    ctx.globalAlpha = 1;
    // A crooked house on the hill
    hills(ctx, 1010, { height: 46, length: 250, shift: 5.1 }, dark);
    ctx.fillStyle = dark;
    for (const [x, y, w, h, roof] of [
      [450, 830, 120, 180, 90],
      [545, 770, 76, 240, 120],
      [610, 860, 96, 160, 76],
    ] as const) {
      ctx.fillRect(x, y, w, h);
      polygon(ctx, [
        [x - 16, y],
        [x + w * 0.56, y - roof],
        [x + w + 16, y],
      ]);
      ctx.fill();
    }
    ctx.fillStyle = light;
    for (const [x, y] of [
      [485, 870],
      [530, 870],
      [572, 800],
      [572, 860],
      [645, 900],
    ] as const) {
      ctx.beginPath();
      ctx.roundRect(x, y, 22, 32, [11, 11, 0, 0]);
      ctx.fill();
    }
    const tree = (x: number, y: number, angle: number, length: number, width: number) => {
      const [tx, ty] = [x + Math.sin(angle) * length, y - Math.cos(angle) * length];
      ctx.strokeStyle = dark;
      ctx.lineCap = 'round';
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.sin(angle + 0.5) * length * 0.5, (y + ty) / 2, tx, ty);
      ctx.stroke();
      if (length < 34) return;
      for (const side of [-1, 1]) {
        const next = angle + side * between(random, 0.35, 0.8);
        tree(tx, ty, next, length * between(random, 0.62, 0.78), width * 0.62);
      }
    };
    tree(85, 1180, 0.12, 190, 40);
    tree(1010, 1180, -0.15, 170, 36);
    const bat = (x: number, y: number, r: number, turn: number) => {
      at(ctx, x, y, turn, () => {
        ctx.fillStyle = dark;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.13, r * 0.26, 0, 0, TAU);
        ctx.fill();
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(side * r * 0.05, -r * 0.1);
          ctx.quadraticCurveTo(side * r * 0.4, -r * 0.55, side * r, -r * 0.35);
          ctx.quadraticCurveTo(side * r * 0.82, -r * 0.05, side * r * 0.8, r * 0.14);
          ctx.quadraticCurveTo(side * r * 0.62, -r * 0.04, side * r * 0.5, r * 0.2);
          ctx.quadraticCurveTo(side * r * 0.32, 0, side * r * 0.05, r * 0.2);
          ctx.fill();
          polygon(ctx, [
            [side * r * 0.02, -r * 0.2],
            [side * r * 0.12, -r * 0.4],
            [side * r * 0.13, -r * 0.14],
          ]);
          ctx.fill();
        }
      });
    };
    for (const [x, y, r, turn] of [
      [400, 640, 62, -0.2],
      [715, 610, 74, 0.2],
      [820, 735, 46, -0.1],
      [250, 730, 50, 0.25],
      [660, 690, 36, 0],
    ] as const) {
      bat(x, y, r, turn);
    }
    hills(ctx, 1165, { height: 16, length: 170, shift: 1 }, dark);
    const pumpkin = (x: number, y: number, r: number, face: number) => {
      glow(ctx, x, y, r * 1.7, light, 0.3);
      ctx.fillStyle = '#5b7a34';
      ctx.beginPath();
      ctx.moveTo(x - r * 0.12, y - r * 0.7);
      ctx.quadraticCurveTo(x - r * 0.06, y - r * 1.05, x + r * 0.22, y - r * 1.12);
      ctx.lineTo(x + r * 0.3, y - r * 1);
      ctx.quadraticCurveTo(x + r * 0.12, y - r * 0.92, x + r * 0.14, y - r * 0.7);
      ctx.fill();
      for (const [dx, w] of [
        [-0.62, 0.4],
        [0.62, 0.4],
        [-0.34, 0.46],
        [0.34, 0.46],
        [0, 0.44],
      ] as const) {
        const fill = ctx.createRadialGradient(x + dx * r, y - r * 0.3, r * 0.1, x + dx * r, y, r);
        fill.addColorStop(0, light);
        fill.addColorStop(0.3, orange);
        fill.addColorStop(1, brown);
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.ellipse(x + dx * r, y, w * r, r * (0.8 - Math.abs(dx) * 0.16), 0, 0, TAU);
        ctx.fill();
      }
      if (face === 0) return;
      ctx.fillStyle = light;
      ctx.strokeStyle = dark;
      ctx.lineWidth = r * 0.05;
      for (const side of [-1, 1]) {
        polygon(ctx, [
          [x + side * r * 0.2, y - r * 0.12],
          [x + side * r * 0.56, y - r * 0.16],
          [x + side * r * (face === 1 ? 0.4 : 0.5), y - r * 0.42],
        ]);
        ctx.stroke();
        ctx.fill();
      }
      polygon(ctx, [
        [x - r * 0.62, y + r * 0.08],
        [x - r * 0.36, y + r * 0.2],
        [x - r * 0.26, y + r * 0.1],
        [x - r * 0.12, y + r * 0.24],
        [x + r * 0.12, y + r * 0.24],
        [x + r * 0.26, y + r * 0.1],
        [x + r * 0.36, y + r * 0.2],
        [x + r * 0.62, y + r * 0.08],
        [x + r * 0.42, y + r * 0.44],
        [x + r * 0.16, y + r * 0.52],
        [x + r * 0.08, y + r * 0.4],
        [x - r * 0.08, y + r * 0.4],
        [x - r * 0.16, y + r * 0.52],
        [x - r * 0.42, y + r * 0.44],
      ]);
      ctx.stroke();
      ctx.fill();
    };
    pumpkin(470, 1190, 74, 0);
    pumpkin(250, 1200, 142, 1);
    pumpkin(815, 1190, 158, 2);
    pumpkin(610, 1255, 96, 1);
    pumpkin(80, 1290, 74, 0);
  },
};

function heart(ctx: Context, r: number): void {
  ctx.beginPath();
  ctx.moveTo(0, r * 0.9);
  ctx.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.95, -r * 1.05, 0, -r * 0.42);
  ctx.bezierCurveTo(r * 0.95, -r * 1.05, r * 1.5, -r * 0.1, 0, r * 0.9);
  ctx.closePath();
}

export const hearts: Motif = {
  styles: ['party'],
  fits: ['valentine', 'anniversary', 'wedding', 'mother', 'thanks', 'recovery'],
  text: { x: MIDDLE, y: 455, w: 600, h: 470 },
  palettes: [
    {
      paper: ['#ffe3e8', '#ffd0da', '#ffc2cf'],
      parts: ['#e23a5f', '#ff7d97', '#b91d45', '#ffffff', '#ffb3c2'],
      panel: '#fff8f8',
      ink: '#4c1f2e',
      accent: '#c21e4a',
    },
    {
      paper: ['#5c0f2a', '#7d1737', '#8f1f3c'],
      parts: ['#ff5a78', '#ff9aa8', '#d42a50', '#ffd9b0', '#a83050'],
      panel: '#6b1230',
      ink: '#fff1ea',
      accent: '#ffc58f',
    },
    {
      paper: ['#efe6fb', '#e4daf7', '#f7dcea'],
      parts: ['#8a5fd0', '#d071b8', '#5e3aa6', '#ffffff', '#c9b2ee'],
      panel: '#fdfaff',
      ink: '#322352',
      accent: '#7a3aa8',
    },
  ],
  paint(ctx, { paper, parts, panel }) {
    const random = randomFrom(52);
    sky(ctx, paper);
    const placed: [number, number, number][] = [];
    const outside = (x: number, y: number, r: number) => {
      const [dx, dy] = [(x - MIDDLE) / (470 + r * 0.4), (y - 650) / (430 + r * 0.4)];
      return Math.hypot(dx, dy) > 1;
    };
    for (let i = 0; i < 6000 && placed.length < 150; i += 1) {
      const r = placed.length < 26 ? between(random, 52, 84) : between(random, 14, 44);
      const [x, y] = [random() * WIDTH, random() * HEIGHT];
      if (!outside(x, y, r)) continue;
      if (placed.some(([px, py, pr]) => Math.hypot(px - x, py - y) < pr + r + 4)) continue;
      placed.push([x, y, r]);
      at(ctx, x, y, between(random, -0.5, 0.5), () => {
        const color = pick(random, parts);
        heart(ctx, r);
        if (random() < 0.22) {
          ctx.strokeStyle = color;
          ctx.lineWidth = r * 0.14;
          ctx.stroke();
          return;
        }
        ctx.fillStyle = color;
        ctx.fill();
        ctx.fillStyle = '#ffffff44';
        ctx.beginPath();
        ctx.ellipse(-r * 0.5, -r * 0.35, r * 0.14, r * 0.26, 0.7, 0, TAU);
        ctx.fill();
      });
    }
    ctx.save();
    ctx.shadowColor = '#5a102833';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 12;
    at(ctx, MIDDLE, 660, 0, () => {
      heart(ctx, 478);
      ctx.fillStyle = panel!;
      ctx.fill();
    });
    ctx.restore();
    at(ctx, MIDDLE, 660, 0, () => {
      heart(ctx, 452);
      ctx.strokeStyle = parts[1]!;
      ctx.lineWidth = 4;
      ctx.setLineDash([4, 16]);
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.setLineDash([]);
    });
  },
};

export const lullaby: Motif = {
  styles: ['party', 'nature'],
  fits: ['baby', 'birthday', 'recovery'],
  text: { x: MIDDLE, y: 690, w: 800, h: 470 },
  palettes: [
    {
      paper: ['#c9e4fb', '#e4effc', '#fdeff4'],
      parts: ['#ffd978', '#f3a7bd', '#8fb8ea', '#ffffff', '#5a6b94'],
      ink: '#34466b',
      accent: '#a83e69',
    },
    {
      paper: ['#1d2752', '#38427a', '#6a5f9c'],
      parts: ['#ffe39a', '#f7b4c8', '#9cc4f5', '#ffffff', '#1a2145'],
      ink: '#ffffff',
      accent: '#ffe6a8',
    },
    {
      paper: ['#fff3da', '#fdeed9', '#e6f3e4'],
      parts: ['#f7c55b', '#f09d7d', '#86bfa6', '#ffffff', '#6d5a44'],
      ink: '#4a4233',
      accent: '#a04a26',
    },
  ],
  paint(ctx, { paper, parts }) {
    const [gold, pink, blue, white, line] = parts as Five;
    const random = randomFrom(4);
    sky(ctx, paper);
    glow(ctx, MIDDLE, 330, 400, white, 0.5);
    const softCloud = (x: number, y: number, size: number) => {
      ctx.fillStyle = white;
      ctx.beginPath();
      for (const [dx, dy, r] of [
        [-1.2, 0.2, 0.5],
        [-0.5, -0.2, 0.75],
        [0.4, -0.1, 0.68],
        [1.15, 0.22, 0.48],
        [0, 0.3, 0.6],
      ] as const) {
        ctx.moveTo(x + (dx + r) * size, y + dy * size);
        ctx.arc(x + dx * size, y + dy * size, r * size, 0, TAU);
      }
      ctx.fill();
    };
    // A bow in soft colors above the moon
    for (const [r, color] of [
      [430, pink],
      [398, gold],
      [366, blue],
    ] as const) {
      ctx.strokeStyle = `${color}99`;
      ctx.lineWidth = 32;
      ctx.beginPath();
      ctx.arc(MIDDLE, 560, r, Math.PI, 0);
      ctx.stroke();
    }
    at(ctx, MIDDLE, 400, 0.15, () => {
      ctx.fillStyle = gold;
      ctx.beginPath();
      ctx.arc(0, 0, 165, 0.5, Math.PI * 1.55);
      ctx.bezierCurveTo(-120, -90, -90, 90, 145, 79);
      ctx.fill();
      ctx.strokeStyle = line;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-92, -12, 17, 0.2, Math.PI - 0.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-66, 48, 18, 0.1, Math.PI * 0.8);
      ctx.stroke();
      glow(ctx, -104, 34, 26, pink, 0.9);
      // The cap that keeps it warm
      ctx.fillStyle = blue;
      ctx.beginPath();
      ctx.moveTo(-166, -44);
      ctx.quadraticCurveTo(-130, -170, 26, -178);
      ctx.quadraticCurveTo(130, -190, 156, -96);
      ctx.quadraticCurveTo(70, -128, -10, -110);
      ctx.quadraticCurveTo(-90, -96, -118, -32);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = white;
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.moveTo(-164, -40);
      ctx.quadraticCurveTo(-140, -44, -112, -26);
      ctx.stroke();
      disc(ctx, 158, -88, 25, white);
    });
    const star = (x: number, y: number, r: number, color: string) => {
      ctx.fillStyle = color;
      ctx.strokeStyle = color;
      ctx.lineJoin = 'round';
      ctx.lineWidth = r * 0.3;
      polygon(
        ctx,
        Array.from({ length: 10 }, (_, i) => {
          const angle = (i / 10) * TAU - TAU / 4;
          const far = i % 2 === 0 ? r : r * 0.5;
          return [x + Math.cos(angle) * far, y + Math.sin(angle) * far] as const;
        }),
      );
      ctx.fill();
      ctx.stroke();
    };
    for (const [x, length, color, kind] of [
      [110, 230, pink, 0],
      [225, 120, gold, 1],
      [855, 130, blue, 1],
      [970, 250, gold, 0],
    ] as const) {
      ctx.strokeStyle = `${line}66`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, length);
      ctx.stroke();
      if (kind === 0) star(x, length + 34, 34, color);
      else {
        at(ctx, x, length + 30, 0, () => {
          heart(ctx, 34);
          ctx.fillStyle = color;
          ctx.fill();
        });
      }
    }
    softCloud(150, 585, 86);
    softCloud(930, 590, 90);
    softCloud(60, 1260, 120);
    softCloud(330, 1310, 110);
    softCloud(620, 1300, 120);
    softCloud(900, 1290, 125);
    softCloud(1080, 1250, 110);
    for (let i = 0; i < 26; i += 1) {
      const x = i % 2 === 0 ? between(random, 20, 130) : between(random, 950, 1060);
      star(x, between(random, 690, 1130), between(random, 5, 13), pick(random, [gold, pink, blue]));
    }
  },
};
