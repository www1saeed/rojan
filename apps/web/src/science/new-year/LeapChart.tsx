import { useState } from 'react';
import type { NewYear } from './model';
import { useScience, useWidth } from '../use-science';
import { COMMON } from '../common-texts';
import { TEXTS } from './texts';

const HEIGHT = 300;
const TOP = 16;
const BOTTOM = 34;
const START = 52;
const END = 14;

/** When the equinox comes, from noon to noon, for a row of years. */
export function LeapChart(props: {
  years: readonly NewYear[];
  chosen: number;
  onChoose: (year: number) => void;
}) {
  const { years, chosen, onChoose } = props;
  const { text, clock, gregorian, moment, l10n } = useScience(TEXTS);
  const { text: common } = useScience(COMMON);
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hovered, setHovered] = useState<number | null>(null);
  const step = Math.max(0, width - START - END) / years.length;
  const x = (index: number) => START + step * (index + 0.5);
  const y = (hours: number) => HEIGHT - BOTTOM - (hours / 24) * (HEIGHT - TOP - BOTTOM);
  // A line ends where the next year starts again at the bottom.
  const runs: { x: number; y: number }[][] = [[]];
  years.forEach((item, i) => {
    runs.at(-1)!.push({ x: x(i), y: y(item.hours) });
    if (item.leap) runs.push([]);
  });
  const shown = years.findIndex(({ year }) => year === (hovered ?? chosen));
  const tip = years[shown];
  const every = Math.max(1, Math.ceil(44 / (step || 1)));
  return (
    <div className="leap-chart">
      <p className="legend">
        <span data-leap="true">{text('leapYear')}</span>
        <span>{text('commonYear')}</span>
      </p>
      <p className="hint">{text('axis')}</p>
      <div ref={ref} dir="ltr" className="plot" onPointerLeave={() => setHovered(null)}>
        <svg
          width="100%"
          height={HEIGHT}
          viewBox={`0 0 ${width || 1} ${HEIGHT}`}
          role="group"
          aria-label={text('chartLabel', { count: years.length })}
        >
          {[0, 6, 12, 18, 24].map((hour) => (
            <g key={hour}>
              <line
                x1={START}
                x2={width - END}
                y1={y(hour)}
                y2={y(hour)}
                className={hour % 24 ? 'grid' : 'limit'}
              />
              <text x={START - 8} y={y(hour) + 4} className="tick-y">
                {hour % 24 ? clock(((hour + 12) % 24) * 60) : text('noon')}
              </text>
            </g>
          ))}
          {years.map(({ year }, i) =>
            i % every === 0 ? (
              <text key={year} x={x(i)} y={HEIGHT - 10} className="tick-x">
                {l10n.number(year)}
              </text>
            ) : null,
          )}
          {runs.map((run, i) => (
            <polyline key={i} points={run.map((p) => `${p.x},${p.y}`).join(' ')} className="run" />
          ))}
          {tip && (
            <line x1={x(shown)} x2={x(shown)} y1={TOP} y2={HEIGHT - BOTTOM} className="crosshair" />
          )}
          {years.map((item, i) => (
            <g
              key={item.year}
              data-leap={item.leap || undefined}
              data-chosen={item.year === chosen || undefined}
              className="dot"
              onPointerEnter={() => setHovered(item.year)}
              onClick={() => onChoose(item.year)}
            >
              <rect x={x(i) - step / 2} y={TOP} width={step} height={HEIGHT - TOP - BOTTOM} />
              <circle cx={x(i)} cy={y(item.hours)} r={item.year === chosen ? 7 : 4.5} />
            </g>
          ))}
        </svg>
      </div>
      {tip && (
        <p className="chart-tip">
          <strong>{l10n.number(tip.year)}</strong>
          <span>{moment(tip.equinox)}</span>
          <span>{text(tip.leap ? 'leapYear' : 'commonYear')}</span>
        </p>
      )}
      <p className="hint">{text('chartHint')}</p>
      <details>
        <summary>{common('table')}</summary>
        {/* Can be scrolled, so it has to be reachable with the keyboard. */}
        <div className="table" tabIndex={0} role="group" aria-label={common('table')}>
          <table>
            <thead>
              <tr>
                {(['year', 'date', 'time', 'length'] as const).map((key) => (
                  <th key={key} scope="col">
                    {text(key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {years.map(({ year, equinox, leap }) => (
                <tr key={year}>
                  <th scope="row">{l10n.number(year)}</th>
                  <td>{gregorian(equinox.day)}</td>
                  <td>{clock(equinox.minute)}</td>
                  <td>{l10n.number(leap ? 366 : 365)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
