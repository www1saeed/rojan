import { useScience } from '../use-science';
import { shadowOf } from './model';
import { TEXTS } from './texts';

const STICK = 62;
const GROUND = 84;
const FOOT = 26;
const WIDTH = 440;
const LONGEST = (WIDTH - FOOT - 8) / STICK;

/** A stick in the sun. Asr begins when its shadow has grown by its own length since noon. */
export function Shadow({ altitude, highest }: { altitude: number; highest: number }) {
  const { text, decimal, label } = useScience(TEXTS);
  const shadow = shadowOf(altitude);
  const noon = shadowOf(highest);
  const x = (length: number) => FOOT + length * STICK;
  const fits = shadow !== undefined && shadow <= LONGEST;
  return (
    <>
      <svg
        viewBox={`0 0 ${WIDTH} 112`}
        role="img"
        aria-label={text('shadowLabel')}
        className="shadow"
      >
        <line x1="0" x2={WIDTH} y1={GROUND} y2={GROUND} className="limit" />
        {noon !== undefined &&
          (['shadowNoon', 'shadowAsr'] as const).map((key, i) =>
            noon + i <= LONGEST ? (
              <g key={key}>
                <line x1={x(noon + i)} x2={x(noon + i)} y1={GROUND - 9} y2={GROUND + 9} />
                <text x={x(noon + i)} y={GROUND + 23}>
                  {label(text(key))}
                </text>
              </g>
            ) : null,
          )}
        {fits && (
          <>
            <line x1={FOOT} x2={x(shadow)} y1={GROUND - STICK} y2={GROUND} className="sunbeam" />
            <line x1={FOOT} x2={x(shadow)} y1={GROUND} y2={GROUND} className="cast" />
          </>
        )}
        <line x1={FOOT} x2={FOOT} y1={GROUND} y2={GROUND - STICK} className="stick" />
      </svg>
      <p aria-live="polite" className="verdict">
        {fits && noon !== undefined
          ? text('shadowNow', { n: decimal(shadow, 1), noon: decimal(noon, 1) })
          : text(shadow === undefined ? 'shadowNone' : 'shadowLong')}
      </p>
    </>
  );
}
