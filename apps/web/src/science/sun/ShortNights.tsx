import type { DayNumber } from '@rojan/calendar-core';
import { useMemo, useState } from 'react';
import { engine } from '../../calendar';
import { newYearDay } from '../new-year/model';
import { useScience, useWidth } from '../use-science';
import { depths } from './model';
import { TEXTS } from './texts';

const HEIGHT = 250;
const TOP = 14;
const BOTTOM = 28;
const START = 44;
const END = 12;
const DEEPEST = -90;

/** The nights of a year in which dawn has no beginning, for any northern latitude. */
export function ShortNights({ today, angle }: { today: DayNumber; angle: number }) {
  const { l10n, text, decimal, label } = useScience(TEXTS);
  const [latitude, setLatitude] = useState(55);
  const [ref, width] = useWidth<HTMLDivElement>();
  const { year } = engine.fromDayNumber(today, 'solar-hijri');
  const first = newYearDay(year);
  const length = newYearDay(year + 1) - first;
  const nights = useMemo(() => depths(first, length, latitude), [first, length, latitude]);
  const inner = Math.max(1, width - START - END);
  const x = (index: number) => START + (index / (length - 1)) * inner;
  const y = (degrees: number) => TOP + ((10 - degrees) / (10 - DEEPEST)) * (HEIGHT - TOP - BOTTOM);
  const without = nights.filter((depth) => depth > -angle).length;
  const line = nights.map((depth, i) => `${x(i)},${y(depth)}`);
  // Only the part above the limit is filled.
  const area = nights.map((depth, i) => `${x(i)},${y(Math.max(depth, -angle))}`);
  const values = { n: without, angle: decimal(angle, angle % 1 ? 1 : 0) };
  return (
    <>
      <p className="hint">{text('depthAxis')}</p>
      <div ref={ref} dir="ltr" className="plot">
        <svg
          width="100%"
          height={HEIGHT}
          viewBox={`0 0 ${width || 1} ${HEIGHT}`}
          role="img"
          aria-label={text('northLabel', { n: latitude })}
        >
          {[0, -30, -60, -90].map((degrees) => (
            <g key={degrees}>
              <line x1={START} x2={width - END} y1={y(degrees)} y2={y(degrees)} className="grid" />
              <text x={START - 6} y={y(degrees) + 4} className="tick-y">
                {degrees < 0 && '−'}
                {l10n.number(Math.abs(degrees))}°
              </text>
            </g>
          ))}
          {[1, 4, 7, 10].map((month) => (
            <text
              key={month}
              x={x(engine.toDayNumber({ calendar: 'solar-hijri', year, month, day: 1 }) - first)}
              y={HEIGHT - 8}
              className="month-tick"
            >
              {label(l10n.monthName('solar-hijri', month))}
            </text>
          ))}
          <polygon
            points={`${x(0)},${y(-angle)} ${area.join(' ')} ${x(length - 1)},${y(-angle)}`}
            className="bright-nights"
          />
          <line x1={START} x2={width - END} y1={y(-angle)} y2={y(-angle)} className="limit" />
          <text x={width - END} y={y(-angle) + 16} className="tick-y">
            {label(text('threshold'))}
          </text>
          <polyline points={line.join(' ')} className="night-line" />
        </svg>
      </div>
      <div className="year-choice">
        <strong>{text('north', { n: latitude })}</strong>
        <input
          type="range"
          min={0}
          max={66}
          value={latitude}
          aria-label={text('latitude')}
          aria-valuetext={text('north', { n: latitude })}
          onChange={(e) => setLatitude(Number(e.target.value))}
        />
      </div>
      <p aria-live="polite" className="verdict">
        {text(without ? 'daysWithout' : 'daysWithoutNone', values)}
      </p>
    </>
  );
}
