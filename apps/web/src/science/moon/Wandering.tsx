import { useMemo, useState } from 'react';
import { useApp } from '../../context';
import { sunOn } from '../new-year/model';
import { useScience, useWidth } from '../use-science';
import { wandering } from './model';
import { TEXTS } from './texts';

/** After about 33 years, a month is back at its place. */
export const WANDERING_YEARS = 34;
const HEIGHT = 330;
const TOP = 8;
const BOTTOM = 26;
const START = 70;
const END = 6;
const YEAR = 366;
/** Days of the year with which the seasons begin and end. */
const SEASONS = [
  ['spring', 0, 93],
  ['summer', 93, 186],
  ['autumn', 186, 276],
  ['winter', 276, YEAR],
] as const;

/** A lunar month on its way through the solar year. */
export function Wandering({ first }: { first: number }) {
  const { l10nFor } = useApp();
  const { l10n, text, gregorian, solar, label } = useScience(TEXTS);
  const [month, setMonth] = useState(9);
  const [year, setYear] = useState(first);
  const [ref, width] = useWidth<HTMLDivElement>();
  const row = useMemo(() => wandering(month, first, WANDERING_YEARS), [month, first]);
  const chosen = row[year - first]!;
  const step = Math.max(0, width - START - END) / WANDERING_YEARS;
  const scale = (HEIGHT - TOP - BOTTOM) / YEAR;
  const y = (days: number) => TOP + days * scale;
  const every = Math.max(1, Math.ceil(46 / (step || 1)));
  const { daylight } = sunOn(chosen.start + 14);
  const names = l10n.monthNames('lunar-hijri');
  return (
    <>
      <div className="fields">
        <label>
          {text('wanderMonth')}
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {names.map((name, i) => (
              <option key={name} value={i + 1}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div ref={ref} dir="ltr" className="plot wandering">
        <svg
          width="100%"
          height={HEIGHT}
          viewBox={`0 0 ${width || 1} ${HEIGHT}`}
          role="img"
          aria-label={text('wanderLabel', {
            month: names[month - 1]!,
            first,
            last: first + WANDERING_YEARS - 1,
          })}
        >
          {SEASONS.map(([season, from, to]) => (
            <g key={season}>
              <line x1={START} x2={width - END} y1={y(from)} y2={y(from)} className="grid" />
              <text x={START - 8} y={y((from + to) / 2) + 4} className="tick-y">
                {label(text(season))}
              </text>
            </g>
          ))}
          <line x1={START} x2={width - END} y1={y(YEAR)} y2={y(YEAR)} className="grid" />
          {row.map((item, i) => {
            const end = item.position + item.length;
            const box = { x: START + i * step + 1, width: Math.max(0, step - 2), rx: 2 };
            return (
              <g
                key={item.year}
                data-chosen={item.year === year || undefined}
                onClick={() => setYear(item.year)}
              >
                <rect {...box} y={TOP} height={HEIGHT - TOP - BOTTOM} className="grip" />
                <rect
                  {...box}
                  y={y(item.position)}
                  height={(Math.min(end, YEAR) - item.position) * scale}
                />
                {/* At the turn of the year, the rest is at the top again. */}
                {end > YEAR && <rect {...box} y={y(0)} height={(end - YEAR) * scale} />}
                {i % every === 0 && (
                  <text x={START + (i + 0.5) * step} y={HEIGHT - 6} className="tick-x">
                    {l10n.number(item.year)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="year-choice">
        <strong>{l10n.number(year)}</strong>
        <input
          type="range"
          min={first}
          max={first + WANDERING_YEARS - 1}
          value={year}
          aria-label={text('year')}
          aria-valuetext={l10n.number(year)}
          onChange={(e) => setYear(Number(e.target.value))}
        />
      </div>
      <dl aria-live="polite" className="readings">
        <div>
          <dt>
            {l10nFor('lunar-hijri').monthAndYear({ calendar: 'lunar-hijri', year, month })}:{' '}
            {text('begins')}
          </dt>
          <dd>
            {solar(chosen.start)} ({gregorian(chosen.start)})
          </dd>
        </div>
        <div>
          <dt>{text('daylight')}</dt>
          <dd>{text('hours', { h: Math.floor(daylight / 60), m: daylight % 60 })}</dd>
        </div>
      </dl>
      <p className="hint">{text('approximate')}</p>
    </>
  );
}
