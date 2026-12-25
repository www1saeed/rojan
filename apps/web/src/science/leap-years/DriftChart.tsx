import type { PointerEvent } from 'react';
import { useScience, useWidth } from '../use-science';
import { drift, FIRST, LAST, RULES, type LeapRule } from './model';
import { TEXTS } from './texts';

const HEIGHT = 320;
const TOP = 12;
const BOTTOM = 32;
const START = 44;
const END = 14;
/** Days at the top and at the bottom. */
const HIGH = 4;
const LOW = -18;
const STEP = 100;

export type Name = keyof typeof RULES | 'own';
export const NAMES: readonly Name[] = ['persian', 'gregorian', 'julian', 'own'];

/** How far the equinox has moved in each calendar, over two thousand years. */
export function DriftChart(props: { year: number; own: LeapRule; onYear: (year: number) => void }) {
  const { year, own, onYear } = props;
  const { l10n, text } = useScience(TEXTS);
  const [ref, width] = useWidth<HTMLDivElement>();
  const inner = Math.max(1, width - START - END);
  const x = (value: number) => START + ((value - FIRST) / (LAST - FIRST)) * inner;
  const y = (days: number) => TOP + ((HIGH - days) / (HIGH - LOW)) * (HEIGHT - TOP - BOTTOM);
  const years = Array.from({ length: (LAST - FIRST) / STEP + 1 }, (_, i) => FIRST + i * STEP);
  const rules: Record<Name, LeapRule> = { ...RULES, own };

  const follow = (event: PointerEvent) => {
    // With a finger, only a tap or a drag that has begun here.
    if (event.type === 'pointermove' && event.buttons === 0) return;
    const box = event.currentTarget.getBoundingClientRect();
    const value = FIRST + ((event.clientX - box.left - START) / inner) * (LAST - FIRST);
    onYear(Math.round(Math.min(LAST, Math.max(FIRST, value))));
  };
  return (
    <div ref={ref} dir="ltr" className="plot drift">
      <svg
        width="100%"
        height={HEIGHT}
        viewBox={`0 0 ${width || 1} ${HEIGHT}`}
        role="img"
        aria-label={text('driftLabel', { first: FIRST, last: LAST })}
        onPointerDown={follow}
        onPointerMove={follow}
      >
        <clipPath id="drift-area">
          <rect x={START} y={TOP - 6} width={inner} height={HEIGHT - TOP - BOTTOM + 12} />
        </clipPath>
        {[4, 0, -4, -8, -12, -16].map((days) => (
          <g key={days}>
            <line
              x1={START}
              x2={width - END}
              y1={y(days)}
              y2={y(days)}
              className={days ? 'grid' : 'limit'}
            />
            <text x={START - 8} y={y(days) + 4} className="tick-y">
              {days < 0 ? '−' : days > 0 ? '+' : ''}
              {l10n.number(Math.abs(days))}
            </text>
          </g>
        ))}
        {[1000, 1500, 2000, 2500, 3000].map((value) => (
          <text
            key={value}
            x={x(value)}
            y={HEIGHT - 8}
            className="tick-x"
            data-end={value === LAST || undefined}
          >
            {l10n.number(value)}
          </text>
        ))}
        <line x1={x(year)} x2={x(year)} y1={TOP} y2={HEIGHT - BOTTOM} className="crosshair" />
        <g clipPath="url(#drift-area)">
          {NAMES.map((name) => (
            <g key={name} data-rule={name}>
              <polyline
                points={years.map((at) => `${x(at)},${y(drift(rules[name], at))}`).join(' ')}
              />
              <circle cx={x(year)} cy={y(drift(rules[name], year))} r="5" />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
