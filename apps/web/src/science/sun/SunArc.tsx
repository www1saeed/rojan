import type { PointerEvent } from 'react';
import { useScience, useWidth } from '../use-science';
import type { SunDay } from './model';
import { TEXTS } from './texts';

const HEIGHT = 300;
const TOP = 14;
const BOTTOM = 26;
const START = 40;
const END = 12;

/** Height of the sun from midnight to midnight, with the angles and times of a method. */
export function SunArc(props: {
  sun: SunDay;
  minute: number;
  altitude: number;
  /** Degrees below the horizon that matter for the method. */
  angles: readonly number[];
  marks: readonly { key: string; minute: number; altitude: number }[];
  onMinute: (minute: number) => void;
}) {
  const { sun, minute, altitude, angles, marks, onMinute } = props;
  const { l10n, text, clock } = useScience(TEXTS);
  const [ref, width] = useWidth<HTMLDivElement>();
  const inner = Math.max(1, width - START - END);
  const x = (value: number) => START + (value / 1440) * inner;
  const y = (degrees: number) => TOP + ((90 - degrees) / 180) * (HEIGHT - TOP - BOTTOM);
  const signed = (degrees: number) => `${degrees < 0 ? '−' : ''}${l10n.number(Math.abs(degrees))}°`;

  const follow = (event: PointerEvent) => {
    if (event.type === 'pointermove' && event.buttons === 0) return;
    const box = event.currentTarget.getBoundingClientRect();
    const value = ((event.clientX - box.left - START) / inner) * 1440;
    onMinute(Math.round(Math.min(1439, Math.max(0, value))));
  };
  return (
    <div ref={ref} dir="ltr" className="sun-arc">
      <svg
        width="100%"
        height={HEIGHT}
        viewBox={`0 0 ${width || 1} ${HEIGHT}`}
        role="img"
        aria-label={text('arcLabel')}
        onPointerDown={follow}
        onPointerMove={follow}
      >
        <rect x={START} y={y(0)} width={inner} height={y(-90) - y(0)} className="ground" />
        {[90, 60, 30, 0, -30, -60, -90].map((degrees) => (
          <g key={degrees}>
            <line
              x1={START}
              x2={width - END}
              y1={y(degrees)}
              y2={y(degrees)}
              className={degrees ? 'sky-grid' : 'horizon'}
            />
            <text x={START - 6} y={y(degrees) + 4} className="tick-y">
              {signed(degrees)}
            </text>
          </g>
        ))}
        {[0, 6, 12, 18, 24].map((hour) => (
          <text
            key={hour}
            x={x(hour * 60)}
            y={HEIGHT - 6}
            className="tick-x"
            data-end={hour === 24 || undefined}
          >
            {clock(hour * 60)}
          </text>
        ))}
        {angles.map((angle) => (
          <line
            key={angle}
            x1={START}
            x2={width - END}
            y1={y(-angle)}
            y2={y(-angle)}
            className="angle"
          />
        ))}
        <polyline
          points={sun.path.map((point) => `${x(point.minute)},${y(point.altitude)}`).join(' ')}
          className="sun-path"
        />
        {marks.map((mark) => (
          <circle
            key={mark.key}
            cx={x(mark.minute)}
            cy={y(mark.altitude)}
            r="4.5"
            className="mark"
          />
        ))}
        <circle
          cx={x(minute)}
          cy={y(altitude)}
          r="11"
          className="the-sun"
          data-down={altitude < -0.833 || undefined}
        />
      </svg>
    </div>
  );
}
