import { engine } from '../../calendar';
import { COMMON } from '../../science/common-texts';
import { newYearDay } from '../../science/new-year/model';
import { useScience, useWidth } from '../../science/use-science';
import { chineseYear, FIRST_YEAR, LAST_YEAR } from './model';
import { TEXTS } from './texts';

const HEIGHT = 250;
const TOP = 14;
const BOTTOM = 28;
const START = 62;
const END = 8;
/** Days since 1 January that the drawing shows: from 16 January to 26 March. */
const LOW = 15;
const HIGH = 84;

/** The new years around the chosen one, next to Nowruz. */
export function NewYears({ year, onYear }: { year: number; onYear: (year: number) => void }) {
  const { l10n, text, gregorian, label } = useScience(TEXTS);
  const { text: common } = useScience(COMMON);
  const [ref, width] = useWidth<HTMLDivElement>();
  const count = width < 600 ? 20 : 39;
  const from = Math.min(Math.max(year - Math.floor(count / 2), FIRST_YEAR), LAST_YEAR - count + 1);
  const years = Array.from({ length: count }, (_, i) => {
    const { start, leap, end } = chineseYear(from + i);
    const nowruz = newYearDay(from + i - 621);
    return { year: from + i, start, leap, nowruz, length: end - start };
  });
  const step = Math.max(0, width - START - END) / count;
  const x = (index: number) => START + step * (index + 0.5);
  const y = (days: number) => TOP + ((HIGH - days) / (HIGH - LOW)) * (HEIGHT - TOP - BOTTOM);
  const place = (item: (typeof years)[number]) =>
    item.start - engine.toDayNumber({ calendar: 'gregorian', year: item.year, month: 1, day: 1 });
  const every = Math.max(1, Math.ceil(44 / (step || 1)));
  const lines = [
    [20, text('early')],
    [51, text('late')],
    [79, text('nowruz')],
  ] as const;
  return (
    <>
      <p className="legend">
        <span data-leap="true">{text('longYear')}</span>
        <span>{text('shortYear')}</span>
      </p>
      <div ref={ref} dir="ltr" className="plot">
        <svg
          width="100%"
          height={HEIGHT}
          viewBox={`0 0 ${width || 1} ${HEIGHT}`}
          role="img"
          aria-label={text('chartLabel')}
        >
          {lines.map(([days, name]) => (
            <g key={days}>
              <line
                x1={START}
                x2={width - END}
                y1={y(days)}
                y2={y(days)}
                className={days === 79 ? 'limit' : 'grid'}
              />
              <text x={START - 6} y={y(days) + 4} className="tick-y">
                {label(name)}
              </text>
            </g>
          ))}
          <polyline
            points={years.map((item, i) => `${x(i)},${y(place(item))}`).join(' ')}
            className="run"
          />
          {years.map((item, i) => (
            <g
              key={item.year}
              className="dot"
              data-leap={item.leap ? true : undefined}
              data-chosen={item.year === year || undefined}
              onClick={() => onYear(item.year)}
            >
              <title>{gregorian(item.start)}</title>
              <rect x={x(i) - step / 2} y={TOP} width={step} height={HEIGHT - TOP - BOTTOM} />
              <circle cx={x(i)} cy={y(place(item))} r={item.year === year ? 7 : 4.5} />
              {i % every === 0 && (
                <text x={x(i)} y={HEIGHT - 8} className="tick-x">
                  {l10n.number(item.year)}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
      <details>
        <summary>{common('table')}</summary>
        <div className="table" tabIndex={0} role="group" aria-label={common('table')}>
          <table>
            <thead>
              <tr>
                {(['newYear', 'before', 'leapMonth'] as const).map((key) => (
                  <th key={key} scope="col">
                    {text(key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {years.map((item) => (
                <tr key={item.year}>
                  <th scope="row">{gregorian(item.start)}</th>
                  <td>{l10n.number(item.nowruz - item.start)}</td>
                  <td>{item.leap ? text('after', { n: item.leap }) : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
