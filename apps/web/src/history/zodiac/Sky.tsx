import { useRef, type PointerEvent } from 'react';
import { useScience, useWidth } from '../../science/use-science';
import { CONSTELLATIONS } from './constellations';
import { apart, precession, SIGNS } from './model';
import { TEXTS } from './texts';

const HEIGHT = 330;
const BAND = 30;
const MIDDLE = 172;
/** Pixels for a degree. */
const SCALE = 7;

/**
 * The part of the sky around the sun, as if it could be seen by day. As when looking south, the east
 * is on the left, so the sun wanders to the left in the course of the year.
 */
export function Sky(props: {
  longitude: number;
  year: number;
  label: string;
  /** By how many degrees the sky was dragged. */
  onTurn: (degrees: number) => void;
}) {
  const { longitude, year, onTurn } = props;
  const { text, label } = useScience(TEXTS);
  const [ref, width] = useWidth<HTMLDivElement>();
  const grab = useRef<number>(undefined);
  const x = (away: number) => width / 2 - away * SCALE;
  const shift = precession(year);

  /** A part of a band, with its name in the middle of what can be seen of it. */
  const part = (
    from: number,
    length: number,
    y: number,
    id: (typeof CONSTELLATIONS)[number]['id'],
    kind: string,
  ) => {
    const start = apart(longitude, from + length / 2) - length / 2;
    const left = Math.max(0, x(start + length));
    const right = Math.min(width, x(start));
    if (right <= left) return null;
    const now = start <= 0 && start + length > 0;
    const name = text(id);
    return (
      <g key={kind + id} className={kind} data-now={now || undefined}>
        <rect x={left + 1} y={y} width={Math.max(0, right - left - 2)} height={BAND - 4} rx="4" />
        {name.length * 7.5 + 8 < right - left && (
          <text x={(left + right) / 2} y={y + 18} className="tick-x">
            {label(name)}
          </text>
        )}
      </g>
    );
  };
  const drag = (event: PointerEvent) => {
    if (event.type === 'pointerdown') {
      event.currentTarget.setPointerCapture(event.pointerId);
      grab.current = event.clientX;
    } else if (event.buttons && grab.current !== undefined) {
      const degrees = Math.trunc((event.clientX - grab.current) / SCALE);
      if (!degrees) return;
      grab.current += degrees * SCALE;
      onTurn(degrees);
    }
  };
  return (
    <div ref={ref} dir="ltr" className="zodiac">
      <svg
        width="100%"
        height={HEIGHT}
        viewBox={`0 0 ${width || 1} ${HEIGHT}`}
        role="img"
        aria-label={props.label}
        onPointerDown={drag}
        onPointerMove={drag}
      >
        {SIGNS.map((id, i) => part(i * 30, 30, 0, id, 'zodiac-sign'))}
        {SIGNS.map((id, i) => {
          const at = x(apart(longitude, i * 30));
          return (
            <line key={id} x1={at} x2={at} y1={BAND} y2={HEIGHT - BAND} className="sky-grid" />
          );
        })}
        <line x1="0" x2={width} y1={MIDDLE} y2={MIDDLE} className="angle" />
        {/* Cuts off the figures at the bands. */}
        <svg
          y={BAND}
          width={width}
          height={HEIGHT - 2 * BAND}
          viewBox={`0 ${BAND} ${width || 1} ${HEIGHT - 2 * BAND}`}
        >
          {CONSTELLATIONS.map(({ id, from, lines }) => {
            const base = apart(longitude, from + shift);
            const at = ([l, b]: readonly [number, number]) =>
              [x(base + apart(from, l)), MIDDLE - b * SCALE] as const;
            return (
              <g key={id} className="figure">
                {(lines as readonly (readonly (readonly [number, number])[])[]).map((line, i) => (
                  <g key={i}>
                    <polyline points={line.map((star) => at(star).join()).join(' ')} />
                    {line.map((star, j) => {
                      const [cx, cy] = at(star);
                      return <circle key={j} cx={cx} cy={cy} r="2.2" />;
                    })}
                  </g>
                ))}
              </g>
            );
          })}
        </svg>
        <circle cx={width / 2} cy={MIDDLE} r="13" className="the-sun" />
        <line x1={width / 2} x2={width / 2} y1={BAND - 4} y2={MIDDLE - 18} className="zodiac-now" />
        <line
          x1={width / 2}
          x2={width / 2}
          y1={MIDDLE + 18}
          y2={HEIGHT - BAND + 4}
          className="zodiac-now"
        />
        {CONSTELLATIONS.map(({ id, from }, i) => {
          const next = CONSTELLATIONS[(i + 1) % CONSTELLATIONS.length]!.from;
          return part(
            from + shift,
            (next - from + 360) % 360,
            HEIGHT - BAND + 4,
            id,
            'zodiac-real',
          );
        })}
      </svg>
    </div>
  );
}
