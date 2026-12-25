import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { engine } from '../../calendar';
import { useApp } from '../../context';
import { IconButton } from '../../IconButton';
import { Chapter, Workings } from '../Chapter';
import { LeapChart } from './LeapChart';
import { cycleRemainder, newYear, yearsAround } from './model';
import { Noon } from './Noon';
import { Orbit } from './Orbit';
import { useScience } from '../use-science';
import { TEXTS } from './texts';

/** As many as the cycle has, so that every kind of year is in view. */
const YEARS = 33;

/** Why the year begins on this day, and where leap years come from. */
export function NewYearChapter() {
  const { today } = useApp();
  const { l10n, text, decimal, moment, gregorian } = useScience(TEXTS);
  const next = newYear(engine.fromDayNumber(today, 'solar-hijri').year + 1);
  const [year, setYear] = useState(next.year);
  const { first, last } = engine.yearRange('solar-hijri');
  const chosen = newYear(year);
  // The row of years moves only when the chosen one leaves it.
  const [start, setStart] = useState(() => yearsAround(next.year, YEARS)[0]!);
  const years = useMemo(() => Array.from({ length: YEARS }, (_, i) => newYear(start + i)), [start]);
  const choose = (value: number) => {
    const valid = Math.max(first, Math.min(last, value));
    setYear(valid);
    if (valid < start || valid >= start + YEARS) setStart(yearsAround(valid, YEARS)[0]!);
  };
  const remainder = cycleRemainder(year);
  return (
    <Chapter
      id="new-year"
      lead={text('lead')}
      sources={text('sources')}
      facts={
        <dl>
          <div>
            <dt>{text('nextEquinox')}</dt>
            <dd>{moment(next.equinox)}</dd>
          </div>
          <div>
            <dt>{text('nextDay', { year: next.year })}</dt>
            <dd>{gregorian(next.day)}</dd>
          </div>
        </dl>
      }
    >
      <section>
        <h2>{text('orbitTitle')}</h2>
        <p>{text('orbitText')}</p>
        <Orbit today={today} />
        <p className="hint">{text('orbitScale')}</p>
        <h3>{text('monthsTitle')}</h3>
        <p>{text('monthsText')}</p>
      </section>

      <section>
        <h2>{text('noonTitle')}</h2>
        <p>{text('noonText')}</p>
        <div className="panel">
          <div className="year-choice">
            <IconButton
              icon={l10n.locale === 'fa' ? ChevronRight : ChevronLeft}
              label={text('earlier')}
              onClick={() => choose(year - 1)}
            />
            <strong>{l10n.number(year)}</strong>
            <IconButton
              icon={l10n.locale === 'fa' ? ChevronLeft : ChevronRight}
              label={text('later')}
              onClick={() => choose(year + 1)}
            />
            <input
              type="range"
              min={first}
              max={last}
              value={year}
              aria-label={text('year')}
              aria-valuetext={l10n.number(year)}
              onChange={(e) => choose(Number(e.target.value))}
            />
          </div>
          <Noon value={chosen} />
          <Workings title={text('workings', { year })}>
            <ol className="steps">
              <li>
                <b>{decimal(chosen.julianDate, 4)}</b> {text('workEquinox')}
              </li>
              <li>
                <b>{decimal(chosen.julianDate + 3.5 / 24, 4)}</b> {text('workTehran')}
              </li>
              <li>
                <b>{l10n.number(chosen.day)}</b> {text(chosen.uncertain ? 'workClose' : 'workNoon')}
              </li>
            </ol>
          </Workings>
        </div>
      </section>

      <section>
        <h2>{text('leapTitle')}</h2>
        <p>{text('leapText')}</p>
        <div className="panel">
          <LeapChart years={years} chosen={year} onChoose={choose} />
        </div>
      </section>

      <section>
        <h2>{text('ruleTitle')}</h2>
        <p>{text('ruleText', { year })}</p>
        <div className="panel rule">
          <p dir="ltr" className="formula">
            ({l10n.number(8)} × <b>{l10n.number(year)}</b> + {l10n.number(21)}) mod{' '}
            {l10n.number(33)} = <strong>{l10n.number(remainder)}</strong>
          </p>
          <div
            dir="ltr"
            className="cycle"
            role="img"
            aria-label={`${text('remainder')}: ${l10n.number(remainder)}`}
          >
            {Array.from({ length: 33 }, (_, i) => (
              <span
                key={i}
                data-leap={i >= 25 || undefined}
                data-chosen={i === remainder || undefined}
              />
            ))}
          </div>
          <p>{text(remainder >= 25 ? 'ruleLeap' : 'ruleCommon', { year })}</p>
        </div>
        <p>{text('ruleCheck', { first, last })}</p>
      </section>
    </Chapter>
  );
}
