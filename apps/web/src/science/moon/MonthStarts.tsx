import { COMMON } from '../common-texts';
import { useScience, useWidth } from '../use-science';
import { inTehran, monthsOf } from './model';
import { TEXTS } from './texts';

const ROW = 27;
const TOP = 24;
const START = 112;
const END = 40;
/** Days on the scale. */
const FROM = -1;
const TO = 3;

/** How long after the new moon the months of a lunar year begin. */
export function MonthStarts({ year }: { year: number }) {
  const { l10n, text, moment, gregorian, label } = useScience(TEXTS);
  const { text: common } = useScience(COMMON);
  const [ref, width] = useWidth<HTMLDivElement>();
  const months = monthsOf(year);
  const height = TOP + months.length * ROW + 6;
  const x = (days: number) =>
    START + ((days - FROM) / (TO - FROM)) * Math.max(1, width - START - END);
  const name = (month: number) => l10n.monthName('lunar-hijri', month);
  return (
    <>
      <p className="legend">
        <span>{text('official')}</span>
        <span data-hollow="true">{text('calculated')}</span>
      </p>
      <p className="hint">{text('axis')}</p>
      <div ref={ref} dir="ltr" className="plot">
        <svg
          width="100%"
          height={height}
          viewBox={`0 0 ${width || 1} ${height}`}
          role="img"
          aria-label={text('startLabel', { year })}
        >
          {[-1, 0, 1, 2, 3].map((days) => (
            <g key={days}>
              <line
                x1={x(days)}
                x2={x(days)}
                y1={TOP - 6}
                y2={height}
                className={days ? 'grid' : 'limit'}
              />
              <text x={x(days)} y="12" className="tick-x">
                {days < 0 && '−'}
                {l10n.number(Math.abs(days))}
              </text>
            </g>
          ))}
          <text x={width - 4} y="12" className="tick-y">
            {label(text('length'))}
          </text>
          {months.map(({ month, delay, length, status }, i) => {
            const y = TOP + (i + 0.5) * ROW;
            return (
              <g key={month} className="month-start">
                <text x={START - 10} y={y + 4} className="tick-y">
                  {label(name(month))}
                </text>
                <line x1={x(0)} x2={x(delay)} y1={y} y2={y} />
                <circle
                  cx={x(delay)}
                  cy={y}
                  r="5"
                  data-hollow={status !== 'official' || undefined}
                />
                <text x={width - 4} y={y + 4} className="tick-y">
                  {l10n.number(length)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <details>
        <summary>{common('table')}</summary>
        <div className="table" tabIndex={0} role="group" aria-label={common('table')}>
          <table>
            <thead>
              <tr>
                {(['month', 'newMoonAt', 'first', 'length'] as const).map((key) => (
                  <th key={key} scope="col">
                    {text(key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {months.map((item) => (
                <tr key={item.month}>
                  <th scope="row">{name(item.month)}</th>
                  <td>{moment(inTehran(item.newMoon))}</td>
                  <td>
                    {gregorian(item.start)}
                    {item.status !== 'official' && ` (${text('calculated')})`}
                  </td>
                  <td>{l10n.number(item.length)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
