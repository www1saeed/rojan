import { marchEquinox } from '@rojan/calendar-core/astronomy';
import { useState } from 'react';
import { Chapter, Workings } from '../Chapter';
import { useScience } from '../use-science';
import { DriftChart, NAMES, type Name } from './DriftChart';
import {
  drift,
  EQUINOX_YEAR,
  equinoxDate,
  FIRST,
  LAST,
  RULES,
  yearLength,
  yearsPerDay,
  type LeapRule,
} from './model';
import { SpreadChart } from './SpreadChart';
import { TEXTS } from './texts';

const MANY_YEARS = 10_000;
const LONGEST_CYCLE = 132;
const EXAMPLES: readonly LeapRule[] = [
  { leaps: 1, cycle: 4 },
  { leaps: 7, cycle: 29 },
  { leaps: 31, cycle: 128 },
];

/** Compares the rules for leap years with the sky and with each other. */
export function LeapYearsChapter() {
  const { l10n, text, decimal } = useScience(TEXTS);
  const [year, setYear] = useState(2000);
  const [own, setOwn] = useState<LeapRule>({ leaps: 7, cycle: 29 });
  const rules: Record<Name, LeapRule> = { ...RULES, own };

  const errorOf = (rule: LeapRule) => {
    const years = yearsPerDay(rule);
    if (years > MANY_YEARS) return text('manyYears', { n: MANY_YEARS });
    return text('years', { n: years < 100 ? Math.round(years) : Math.round(years / 10) * 10 });
  };
  const shift = (days: number) => {
    const n = decimal(Math.abs(days), 1);
    if (Math.abs(days) < 0.05) return text('same');
    return text(days < 0 ? 'earlier' : 'later', { n });
  };
  const table: readonly (readonly [Name | 'none', LeapRule])[] = [
    ['none', { leaps: 0, cycle: 1 }],
    ['julian', RULES.julian],
    ['gregorian', RULES.gregorian],
    ['persian', RULES.persian],
    ['own', own],
  ];
  const ownDrift = drift(own, year);
  const days = marchEquinox(year) - marchEquinox(FIRST);
  return (
    <Chapter id="leap-years" lead={text('lead')} sources={text('sources')}>
      <section>
        <h2>{text('restTitle')}</h2>
        <p>{text('restText')}</p>
        <ul className="rules">
          {table.map(([name, rule]) => (
            <li key={name} data-rule={name}>
              <strong>{text(name)}</strong>
              <span>{text(`${name}.about`, { ...rule })}</span>
              <dl>
                <div>
                  <dt>{text('length')}</dt>
                  <dd>{text('days', { n: decimal(yearLength(rule), 4) })}</dd>
                </div>
                <div>
                  <dt>{text('error')}</dt>
                  <dd>{errorOf(rule)}</dd>
                </div>
              </dl>
            </li>
          ))}
          <li data-rule="sky">
            <strong>{text('sky')}</strong>
            <span>{text('sky.about')}</span>
            <dl>
              <div>
                <dt>{text('length')}</dt>
                <dd>{text('days', { n: decimal(EQUINOX_YEAR, 4) })}</dd>
              </div>
            </dl>
          </li>
        </ul>
      </section>

      <section>
        <h2>{text('driftTitle')}</h2>
        <p>{text('driftText')}</p>
        <div className="panel">
          <p className="hint">{text('axis')}</p>
          <DriftChart year={year} own={own} onYear={setYear} />
          <div className="year-choice">
            <strong>{l10n.number(year)}</strong>
            <input
              type="range"
              min={FIRST}
              max={LAST}
              value={year}
              aria-label={text('year')}
              aria-valuetext={l10n.number(year)}
              onChange={(e) => setYear(Number(e.target.value))}
            />
          </div>
          <dl className="shifts">
            {NAMES.map((name) => (
              <div key={name} data-rule={name}>
                <dt>{text(name)}</dt>
                <dd>{shift(drift(rules[name], year))}</dd>
              </div>
            ))}
          </dl>
          <p>
            {text('dates', {
              year,
              gregorian: l10n.dayAndMonth(equinoxDate(year, 'gregorian')),
              julian: l10n.dayAndMonth(equinoxDate(year, 'julian')),
            })}
          </p>
          <Workings title={text('workings')}>
            <ol className="steps">
              <li>
                <b>{decimal(days, 2)}</b> {text('workDays', { first: FIRST, year })}
              </li>
              <li>
                <b>{decimal(365.25 * (year - FIRST), 2)}</b>{' '}
                {text('workRule', { years: year - FIRST })}
              </li>
              <li>
                <b>{decimal(Math.abs(drift(RULES.julian, year)), 2)}</b> {text('workDrift')}
              </li>
            </ol>
          </Workings>

          <h3>{text('ownTitle')}</h3>
          <p>{text('ownText')}</p>
          <div className="own-rule">
            <label>
              <span>
                {text('cycle')}: <b>{l10n.number(own.cycle)}</b>
              </span>
              <input
                type="range"
                min={1}
                max={LONGEST_CYCLE}
                value={own.cycle}
                aria-valuetext={l10n.number(own.cycle)}
                onChange={(e) => {
                  const cycle = Number(e.target.value);
                  // About a quarter is the only sensible share, so it moves along.
                  setOwn({ cycle, leaps: Math.round(cycle * (EQUINOX_YEAR - 365)) });
                }}
              />
            </label>
            <label>
              <span>
                {text('leaps')}: <b>{l10n.number(own.leaps)}</b>
              </span>
              <input
                type="range"
                min={0}
                max={own.cycle}
                value={own.leaps}
                aria-valuetext={l10n.number(own.leaps)}
                onChange={(e) => setOwn({ ...own, leaps: Number(e.target.value) })}
              />
            </label>
          </div>
          <p className="examples">
            {text('try')}:
            {EXAMPLES.map((rule) => (
              <button
                key={rule.cycle}
                type="button"
                aria-pressed={rule.cycle === own.cycle && rule.leaps === own.leaps}
                onClick={() => setOwn(rule)}
              >
                {text('example', { ...rule })}
              </button>
            ))}
          </p>
          <p role="status" className="verdict">
            {text('days', { n: decimal(yearLength(own), 5) })} · {text('error')} {errorOf(own)}
            {(ownDrift > 4 || ownDrift < -18) && ` · ${text('outside')}`}
          </p>
        </div>
        <p>{text('reform')}</p>
      </section>

      <section>
        <h2>{text('spreadTitle')}</h2>
        <p>{text('spreadText')}</p>
        <div className="panel">
          <SpreadChart />
        </div>
        <p>{text('truth')}</p>
      </section>
    </Chapter>
  );
}
