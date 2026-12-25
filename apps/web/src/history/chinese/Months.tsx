import { engine } from '../../calendar';
import { useScience, useWidth } from '../../science/use-science';
import type { chineseYear } from './model';
import { TEXTS } from './texts';

const HEIGHT = 178;
const SUN = 40;
const MOON = 74;
const BLOCK = 46;

/** The months of a year, and above them the days on which the sun enters a sign. */
export function Months({
  year,
  label: name,
}: {
  year: ReturnType<typeof chineseYear>;
  label: string;
}) {
  const { l10n, text, label } = useScience(TEXTS);
  const [ref, width] = useWidth<HTMLDivElement>();
  const { start, end, months, terms } = year;
  const x = (day: number) => ((day - start) / (end - start)) * width;
  const quarters = [];
  for (let day = start; day < end; day += 1) {
    const date = engine.fromDayNumber(day, 'gregorian');
    if (date.day === 1 && date.month % 3 === 1) quarters.push({ day, month: date.month });
  }
  return (
    <div ref={ref} dir="ltr" className="chinese-months">
      <svg
        width="100%"
        height={HEIGHT}
        viewBox={`0 0 ${width || 1} ${HEIGHT}`}
        role="img"
        aria-label={name}
      >
        <line x1="0" x2={width} y1={SUN} y2={SUN} className="angle" />
        {months.map(({ start: first, length, month, leap }) => (
          <g key={first} data-leap={leap || undefined} className="chinese-month">
            <rect
              x={x(first) + 1}
              y={MOON}
              width={Math.max(0, x(first + length) - x(first) - 2)}
              height={BLOCK}
              rx="5"
            />
            <text x={x(first + length / 2)} y={MOON + 28} className="tick-x">
              {l10n.number(month)}
            </text>
          </g>
        ))}
        {terms.map(({ day }) => (
          <g key={day}>
            <line x1={x(day + 0.5)} x2={x(day + 0.5)} y1={SUN} y2={MOON} className="sky-grid" />
            <circle cx={x(day + 0.5)} cy={SUN} r="6" className="the-sun" />
          </g>
        ))}
        {quarters.map(({ day, month }) => (
          <g key={day}>
            <line
              x1={x(day)}
              x2={x(day)}
              y1={MOON + BLOCK + 6}
              y2={HEIGHT - 24}
              className="horizon"
            />
            <text x={Math.min(Math.max(x(day), 24), width - 24)} y={HEIGHT - 8} className="tick-x">
              {label(l10n.monthName('gregorian', month))}
            </text>
          </g>
        ))}
      </svg>
      <p className="visually-hidden">{text('sunMarks')}</p>
    </div>
  );
}
