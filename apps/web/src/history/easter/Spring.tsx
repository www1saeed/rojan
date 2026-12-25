import { engine } from '../../calendar';
import { useScience, useWidth } from '../../science/use-science';
import type { Easter, Reckoning } from './model';
import { TEXTS } from './texts';

const TOP = 26;
const ROW = 74;

/** From the equinox over the full moon to the Sunday, for each reckoning. */
export function Spring(props: {
  year: number;
  rows: readonly (Easter & { reckoning: Reckoning })[];
  label: string;
}) {
  const { year, rows } = props;
  const { l10n, text, label, gregorian } = useScience(TEXTS);
  const [ref, width] = useWidth<HTMLDivElement>();
  // The same days for every year, so that the dates move and not the drawing.
  const first = engine.toDayNumber({ calendar: 'gregorian', year, month: 3, day: 18 });
  const last = first + 53;
  const x = (day: number) =>
    12 + ((day - first + 0.5) / (last - first + 1)) * Math.max(0, width - 24);
  const sundays = Array.from({ length: 8 }, (_, i) => first + ((13 - (first % 7)) % 7) + i * 7);
  const shown = width > 600 ? 1 : 2;
  /** The month is written where it is a new one. */
  const dateOf = (day: number, i: number) => {
    const date = engine.fromDayNumber(day, 'gregorian');
    const before = engine.fromDayNumber(day - 7 * shown, 'gregorian');
    return i === 0 || before.month !== date.month ? l10n.dayAndMonth(date) : l10n.number(date.day);
  };
  const height = TOP + rows.length * ROW;
  return (
    <div ref={ref} dir="ltr" className="spring">
      <svg
        width="100%"
        height={height}
        viewBox={`0 0 ${width || 1} ${height}`}
        role="img"
        aria-label={props.label}
      >
        {sundays
          .filter((day) => day <= last)
          .map((day, i) => (
            <g key={day}>
              <line x1={x(day)} x2={x(day)} y1={TOP} y2={height} className="sky-grid" />
              {i % shown === 0 && (
                <text x={x(day)} y="14" className="tick-x">
                  {label(dateOf(day, i))}
                </text>
              )}
            </g>
          ))}
        {rows.map(({ reckoning, spring, fullMoon, easter }, i) => {
          const y = TOP + i * ROW + 48;
          return (
            <g key={reckoning}>
              <title>{gregorian(easter)}</title>
              <text
                x={l10n.locale === 'fa' ? width - 4 : 4}
                y={y - 26}
                className="spring-name"
                data-end={l10n.locale === 'fa' || undefined}
              >
                {label(text(reckoning))}
              </text>
              <line x1={x(spring)} x2={x(easter)} y1={y} y2={y} className="spring-line" />
              <circle cx={x(spring)} cy={y} r="6" className="the-sun" />
              <circle cx={x(fullMoon)} cy={y} r="8" className="moon-light" />
              <rect
                x={x(easter) - 9}
                y={y - 9}
                width="18"
                height="18"
                rx="5"
                className="spring-easter"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
