import { useState } from 'react';
import { engine } from '../../calendar';
import { useApp } from '../../context';
import { Chapter } from '../../science/Book';
import { useScience } from '../../science/use-science';
import { Picture } from '../Picture';
import { Dates } from './Dates';
import { easterOf, FIRST_YEAR, LAST_YEAR, RECKONINGS } from './model';
import { Spring } from './Spring';
import { TEXTS } from './texts';
import { to } from '../../pages/addresses';

/** Why Easter moves, and why there are two of them. */
export function EasterChapter() {
  const { today } = useApp();
  const { l10n, text, gregorian } = useScience(TEXTS);
  const { year: current } = engine.fromDayNumber(today, 'gregorian');
  const [year, setYear] = useState(current);
  const rows = RECKONINGS.map((reckoning) => ({ reckoning, ...easterOf(year, reckoning) }));
  const [western, orthodox, sky] = rows.map(({ easter }) => easter) as [number, number, number];
  const weeks = (orthodox - western) / 7;
  const verdict = [
    weeks
      ? text(weeks === 1 ? 'oneWeek' : 'apart', {
          western: gregorian(western),
          orthodox: gregorian(orthodox),
          n: weeks,
        })
      : text('together', { western: gregorian(western) }),
    text(sky === western ? 'skyAgrees' : 'skyDiffers', { sky: gregorian(sky) }),
  ].join(' ');
  const choice = (
    <div className="year-choice">
      <strong>{l10n.number(year)}</strong>
      <input
        type="range"
        min={FIRST_YEAR}
        max={LAST_YEAR}
        value={year}
        aria-label={text('year')}
        aria-valuetext={l10n.number(year)}
        onChange={(e) => setYear(Number(e.target.value))}
      />
    </div>
  );
  return (
    <Chapter
      id="easter"
      lead={text('lead')}
      sources={
        <>
          <p>{text('sources')}</p>
          <ul>
            {LINKS.map(([name, url]) => (
              <li key={url}>
                <a href={url} target="_blank" rel="noreferrer" dir="ltr" lang="en">
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </>
      }
    >
      <section>
        <h2>{text('ruleTitle')}</h2>
        <p>{text('ruleText')}</p>
        <div className="sky sun">
          {choice}
          <Spring year={year} rows={rows} label={verdict} />
          <p className="spring-key">
            <span data-mark="spring">{text('markSpring')}</span>
            <span data-mark="moon">{text('markMoon')}</span>
            <span data-mark="easter">{text('markEaster')}</span>
          </p>
          <div className="orbit-controls">
            {[2019, 2024, 2025].map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={value === year}
                onClick={() => setYear(value)}
              >
                {l10n.number(value)}
              </button>
            ))}
          </div>
        </div>
        <p className="verdict" aria-live="polite">
          {verdict}
        </p>
        {year === 2019 && <p>{text('year2019')}</p>}
      </section>

      <section>
        <h2>{text('twoTitle')}</h2>
        <p>{text('twoText')}</p>
        <div className="panel">
          {choice}
          <Dates year={year} onYear={setYear} />
        </div>
      </section>

      <section>
        <h2>{text('reformTitle')}</h2>
        <div className="with-picture">
          <div className="prose">
            <p>{text('reform1')}</p>
            <p>{text('reform2')}</p>
            <p>{text('reform3')}</p>
          </div>
          <Picture id="bull" alt={text('bullAlt')} caption={text('bullCaption')} />
        </div>
      </section>

      <section>
        <h2>{text('nowruzTitle')}</h2>
        <p>{text('nowruzText')}</p>
        <p>
          <a href={to('science/new-year', l10n.locale)}>{text('nowruzLink')}</a>
        </p>
      </section>
    </Chapter>
  );
}

const LINKS = [
  ['US Naval Observatory: The Date of Easter', 'https://aa.usno.navy.mil/faq/easter'],
  [
    'World Council of Churches: Towards a Common Date for Easter (Aleppo, 1997)',
    'https://www.oikoumene.org/resources/documents/towards-a-common-date-for-easter',
  ],
  [
    'US Census Bureau: Easter Dates from 1600 to 2099',
    'https://www.census.gov/data/software/x13as/genhol/easter-dates.html',
  ],
] as const;
