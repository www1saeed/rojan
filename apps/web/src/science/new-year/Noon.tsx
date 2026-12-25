import { direction } from '@rojan/localization';
import type { NewYear } from './model';
import { useScience, useWidth } from '../use-science';
import { TEXTS } from './texts';

const HEIGHT = 178;
const EDGE = 8;

/** The last day of the old year and the first of the new one, with the moment between their noons. */
export function Noon({ value }: { value: NewYear }) {
  const { l10n, text, clock, solar, gregorian } = useScience(TEXTS);
  const [ref, width] = useWidth<HTMLDivElement>();
  const { day, equinox, hours } = value;
  const middle = width / 2;
  const span = Math.max(0, middle - EDGE);
  const noons = [EDGE + span / 2, middle + span / 2] as const;
  const pin = noons[0] + (Math.min(24, Math.max(0, hours)) / 24) * span;
  const label = Math.min(width - 62, Math.max(62, pin));
  const time = equinox.day * 1440 + equinox.minute;
  const key = value.uncertain ? 'close' : time < day * 1440 ? 'after' : 'before';
  return (
    <>
      {/* Time runs from left to right in every language, as in the chart below. */}
      <div ref={ref} dir="ltr">
        <svg
          width="100%"
          height={HEIGHT}
          viewBox={`0 0 ${width || 1} ${HEIGHT}`}
          role="img"
          aria-label={text('noonLabel')}
          className="noon"
          // Puts the day in front of the month.
          direction={direction(l10n.locale)}
        >
          {[day - 1, day].map((shown, i) => (
            <g
              key={i}
              transform={`translate(${i ? middle + 2 : EDGE} 52)`}
              data-new={i || undefined}
            >
              <rect width={Math.max(0, span - 2)} height="78" rx="10" className="noon-day" />
              <text x={span / 2} y="102" className="noon-date">
                {solar(shown)}
              </text>
              <text x={span / 2} y="121" className="noon-other">
                {gregorian(shown)}
              </text>
            </g>
          ))}
          <rect x={noons[0]} y="87" width={span} height="8" rx="4" className="noon-window" />
          {noons.map((x) => (
            <g key={x}>
              <line x1={x} x2={x} y1="66" y2="116" className="noon-line" />
              <text x={x} y="63" className="noon-label">
                {text('noon')}
              </text>
            </g>
          ))}
          <g className="noon-pin" style={{ transform: `translateX(${pin}px)` }}>
            <line y1="38" y2="91" />
            <circle cy="91" r="8" />
          </g>
          <text x={label} y="14" className="noon-equinox">
            {text('equinox')}
          </text>
          <text x={label} y="32" className="noon-time">
            {clock(equinox.minute)}
          </text>
        </svg>
      </div>
      <p role="status" className="verdict">
        {text(key, {
          date: gregorian(equinox.day),
          time: clock(equinox.minute),
          day: gregorian(day),
          year: value.year,
        })}
      </p>
    </>
  );
}
