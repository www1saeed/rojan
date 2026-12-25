import { engine } from '../../calendar';
import { COMMON } from '../../science/common-texts';
import { useScience, useWidth } from '../../science/use-science';
import { easterOf, FIRST_YEAR, LAST_YEAR } from './model';
import { TEXTS } from './texts';

const HEIGHT = 260;
const TOP = 14;
const BOTTOM = 28;
const START = 58;
const END = 8;

/** Both dates in the years around the chosen one. */
export function Dates({ year, onYear }: { year: number; onYear: (year: number) => void }) {
  const { l10n, text, gregorian, solar, label } = useScience(TEXTS);
  const { text: common } = useScience(COMMON);
  const [ref, width] = useWidth<HTMLDivElement>();
  const count = width < 600 ? 16 : 31;
  const from = Math.min(Math.max(year - Math.floor(count / 2), FIRST_YEAR), LAST_YEAR - count + 1);
  const years = Array.from({ length: count }, (_, i) => {
    const value = from + i;
    const start = engine.toDayNumber({ calendar: 'gregorian', year: value, month: 3, day: 21 });
    const western = easterOf(value, 'western').easter;
    const orthodox = easterOf(value, 'orthodox').easter;
    return { year: value, start, western, orthodox };
  });
  const step = Math.max(0, width - START - END) / count;
  const x = (index: number) => START + step * (index + 0.5);
  /** Days after 21 March; the latest date is 8 May. */
  const y = (days: number) => HEIGHT - BOTTOM - (days / 49) * (HEIGHT - TOP - BOTTOM);
  const every = Math.max(1, Math.ceil(44 / (step || 1)));
  return (
    <>
      <p className="legend">
        <span>{text('western')}</span>
        <span data-leap="true">{text('orthodox')}</span>
      </p>
      <div ref={ref} dir="ltr" className="plot">
        <svg
          width="100%"
          height={HEIGHT}
          viewBox={`0 0 ${width || 1} ${HEIGHT}`}
          role="img"
          aria-label={text('chartLabel')}
        >
          {[0, 11, 25, 41].map((days) => (
            <g key={days}>
              <line
                x1={START}
                x2={width - END}
                y1={y(days)}
                y2={y(days)}
                className={days ? 'grid' : 'limit'}
              />
              <text x={START - 6} y={y(days) + 4} className="tick-y">
                {label(l10n.dayAndMonth(engine.fromDayNumber(years[0]!.start + days, 'gregorian')))}
              </text>
            </g>
          ))}
          {years.map((item, i) => (
            <g
              key={item.year}
              className="dot"
              data-chosen={item.year === year || undefined}
              onClick={() => onYear(item.year)}
            >
              <rect x={x(i) - step / 2} y={TOP} width={step} height={HEIGHT - TOP - BOTTOM} />
              <line
                x1={x(i)}
                x2={x(i)}
                y1={y(item.western - item.start)}
                y2={y(item.orthodox - item.start)}
                className="run"
              />
              <g className="dot" data-leap="true" data-chosen={item.year === year || undefined}>
                <circle
                  cx={x(i)}
                  cy={y(item.orthodox - item.start)}
                  r={item.western === item.orthodox ? 8 : 4.5}
                />
              </g>
              <circle cx={x(i)} cy={y(item.western - item.start)} r="4.5" />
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
                {(['western', 'solarDate', 'orthodox', 'weeksApart'] as const).map((key) => (
                  <th key={key} scope="col">
                    {text(key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {years.map((item) => (
                <tr key={item.year}>
                  <th scope="row">{gregorian(item.western)}</th>
                  <td>{solar(item.western)}</td>
                  <td>{l10n.dayAndMonth(engine.fromDayNumber(item.orthodox, 'gregorian'))}</td>
                  <td>{l10n.number((item.orthodox - item.western) / 7)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
