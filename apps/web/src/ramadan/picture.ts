/** What the picture shows, already written in the language of the page. */
export interface TablePicture {
  readonly title: string;
  readonly place: string;
  readonly head: readonly string[];
  readonly rows: readonly { readonly cells: readonly string[]; readonly marked: boolean }[];
  readonly notes: readonly string[];
  readonly rtl: boolean;
}

const WIDTH = 1080;
const ROW = 46;
const MARGIN = 60;
const FONT = "'Vazirmatn Variable', system-ui, sans-serif";

function lines(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const found: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const longer = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(longer).width > width) {
      found.push(line);
      line = word;
    } else line = longer;
  }
  return [...found, line];
}

/** The table of the fasting times as a picture for a family group. */
export function drawTable(table: TablePicture): HTMLCanvasElement {
  const { title, place, head, rows, notes, rtl } = table;
  const canvas = document.createElement('canvas');
  const measure = canvas.getContext('2d')!;
  measure.font = `400 24px ${FONT}`;
  const written = notes.flatMap((note) => lines(measure, note, WIDTH - 2 * MARGIN));
  canvas.width = WIDTH;
  canvas.height = 250 + ROW * (rows.length + 1) + 40 + written.length * 36 + 40;
  const ctx = canvas.getContext('2d')!;
  ctx.direction = rtl ? 'rtl' : 'ltr';
  const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, '#0d1b3d');
  sky.addColorStop(1, '#23306b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, canvas.height);
  // A crescent and stars in the corner away from the title
  const side = (x: number) => (rtl ? x : WIDTH - x);
  ctx.fillStyle = '#f2c65a';
  ctx.beginPath();
  ctx.arc(side(140), 120, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f1e42';
  ctx.beginPath();
  ctx.arc(side(118), 106, 50, 0, Math.PI * 2);
  ctx.fill();
  const start = rtl ? WIDTH - MARGIN : MARGIN;
  ctx.textAlign = 'start';
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 60px ${FONT}`;
  ctx.fillText(title, start, 120);
  ctx.fillStyle = '#f2c65a';
  ctx.font = `500 34px ${FONT}`;
  ctx.fillText(place, start, 180);

  const columns = [0, 0.1, 0.52, 0.77].map((part) => {
    const x = part * (WIDTH - 2 * MARGIN - 40) + 20;
    return rtl ? WIDTH - MARGIN - x : MARGIN + x;
  });
  let y = 250;
  const write = (cells: readonly string[], color: string, weight: number) => {
    ctx.fillStyle = color;
    ctx.font = `${weight} 28px ${FONT}`;
    cells.forEach((cell, i) => ctx.fillText(cell, columns[i]!, y + 32));
    y += ROW;
  };
  write(head, '#f2c65a', 700);
  rows.forEach(({ cells, marked }, i) => {
    ctx.fillStyle = marked ? '#f2c65a38' : i % 2 === 0 ? '#ffffff14' : '#ffffff00';
    ctx.beginPath();
    ctx.roundRect(MARGIN, y, WIDTH - 2 * MARGIN, ROW, 10);
    ctx.fill();
    write(cells, '#ffffff', marked ? 700 : 400);
  });
  y += 40;
  ctx.fillStyle = '#d5dcf2';
  ctx.font = `400 24px ${FONT}`;
  for (const line of written) {
    ctx.fillText(line, start, y);
    y += 36;
  }
  return canvas;
}
