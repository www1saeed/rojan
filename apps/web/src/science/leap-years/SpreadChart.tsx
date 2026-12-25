import { useMemo } from 'react';
import { useScience, useWidth } from '../use-science';
import { positions, spread } from './model';
import { TEXTS } from './texts';

const DAY = 74;
const START = 70;
const END = 10;
const TOP = 22;
const BOTTOM = 26;

/** The equinox of every year in two calendars, on the same scale. */
export function SpreadChart() {
  const all = useMemo(() => positions(), []);
  const first = all[0]!.year;
  const last = all.at(-1)!.year;
  return (
    <>
      {(['gregorian', 'persian'] as const).map((name) => (
        <Panel
          key={name}
          name={name}
          first={first}
          last={last}
          points={all.map((item) => ({ year: item.year, days: item[name] }))}
        />
      ))}
    </>
  );
}

function Panel(props: {
  name: 'gregorian' | 'persian';
  first: number;
  last: number;
  points: readonly { year: number; days: number }[];
}) {
  const { name, first, last, points } = props;
  const { l10n, text, label } = useScience(TEXTS);
  const [ref, width] = useWidth<HTMLDivElement>();
  const days = name === 'gregorian' ? 3 : 1;
  const height = TOP + days * DAY + BOTTOM;
  const x = (year: number) =>
    START + ((year - first) / (last - first)) * Math.max(1, width - START - END);
  const y = (value: number) => TOP + (days - value) * DAY;
  const minutes = spread(points.map((point) => point.days));
  return (
    <figure className="spread">
      <figcaption>
        {text(`${name}Spread`, { h: Math.floor(minutes / 60), m: minutes % 60 })}
      </figcaption>
      <div ref={ref} dir="ltr" className="plot">
        <svg
          width="100%"
          height={height}
          viewBox={`0 0 ${width || 1} ${height}`}
          role="img"
          aria-label={text('spreadLabel', { name: text(name), first, last })}
        >
          {Array.from({ length: days + 1 }, (_, i) => (
            <line
              key={i}
              x1={START}
              x2={width - END}
              y1={y(i)}
              y2={y(i)}
              className={name === 'persian' ? 'limit' : 'grid'}
            />
          ))}
          {name === 'persian'
            ? [0, 1].map((i) => (
                <text key={i} x={START - 8} y={y(i) + 4} className="tick-y">
                  {text('noon')}
                </text>
              ))
            : [0, 1, 2].map((i) => (
                // A date names the whole day, so it is between two lines.
                <text key={i} x={START - 8} y={y(i + 0.5) + 4} className="tick-y">
                  {label(
                    l10n.dayAndMonth({ calendar: 'gregorian', year: first, month: 3, day: 19 + i }),
                  )}
                </text>
              ))}
          {name === 'gregorian' &&
            [1900, 2100].map((year) => (
              <g key={year}>
                <line x1={x(year)} x2={x(year)} y1={TOP - 4} y2={y(0)} className="crosshair" />
                <text x={x(year)} y={TOP - 9} className={year > 2000 ? 'tick-y' : 'tick-x'}>
                  {label(text('noLeap', { year }))}
                </text>
              </g>
            ))}
          <g data-rule={name}>
            {points.map((point) => (
              <circle key={point.year} cx={x(point.year)} cy={y(point.days)} r="2" />
            ))}
          </g>
          {[1850, 1950, 2050].map((year) => (
            <text key={year} x={x(year)} y={height - 6} className="tick-x">
              {l10n.number(year)}
            </text>
          ))}
        </svg>
      </div>
    </figure>
  );
}
