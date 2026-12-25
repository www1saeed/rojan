import { useState } from 'react';
import { engine } from '../../calendar';
import { useApp } from '../../context';
import { Chapter } from '../../science/Book';
import { useScience } from '../../science/use-science';
import { Picture } from '../Picture';
import { Cycle } from './Cycle';
import { calculatedYear, isLong, julian, type Scheme } from './model';
import { TEXTS } from './texts';
import { to } from '../../pages/addresses';

const STEPS = ['before', 'farewell', 'era', 'papyrus', 'tax', 'tables', 'today'] as const;

/** How the months of the moon became the calendar of the Islamic world. */
export function LunarChapter() {
  const { today, l10nFor } = useApp();
  const { l10n, text, gregorian } = useScience(TEXTS);
  const { year: current } = engine.fromDayNumber(today, 'lunar-hijri');
  const [year, setYear] = useState(current);
  const [scheme, setScheme] = useState<Scheme>('khwarizmi');
  const start = calculatedYear(year, scheme);
  const other = calculatedYear(year, scheme === 'khwarizmi' ? 'other' : 'khwarizmi');
  return (
    <Chapter
      id="lunar"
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
        <h2>{text('wayTitle')}</h2>
        <ol className="way">
          {STEPS.map((id) => (
            <li key={id}>
              <p className="way-when">{text(`${id}.when`)}</p>
              <h3>{text(`${id}.title`)}</h3>
              <p>{text(`${id}.text`)}</p>
              {id === 'papyrus' && (
                <Picture id="papyrus" alt={text('papyrusAlt')} caption={text('papyrusCaption')} />
              )}
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2>{text('cycleTitle')}</h2>
        <p>{text('cycleText')}</p>
        <div className="panel">
          <div className="year-choice">
            <strong>{l10n.number(year)}</strong>
            <input
              type="range"
              min={1}
              max={1500}
              value={year}
              aria-label={text('year')}
              aria-valuetext={l10n.number(year)}
              onChange={(e) => setYear(Number(e.target.value))}
            />
          </div>
          <div className="examples">
            {(['khwarizmi', 'other'] as const).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={scheme === id}
                onClick={() => setScheme(id)}
              >
                {text(id)}
              </button>
            ))}
          </div>
          <Cycle year={year} scheme={scheme} />
          <p className="verdict" aria-live="polite">
            {text('verdict', {
              year,
              start: start < REFORM ? l10nFor('gregorian').date(julian(start)) : gregorian(start),
              days: isLong(year, scheme) ? 355 : 354,
            })}{' '}
            {text(start === other ? 'same' : 'differs')}
          </p>
          <p className="hint">{text('calculated')}</p>
        </div>
      </section>

      <section>
        <h2>{text('seasonsTitle')}</h2>
        <p>{text('seasonsText')}</p>
        <p>
          <a href={to('science/moon', l10n.locale)}>{text('seasonsLink')}</a>
        </p>
      </section>
    </Chapter>
  );
}

/** 15 October 1582, the first day of the Gregorian calendar. */
const REFORM = 2_299_161;
const LINKS = [
  [
    'Encyclopaedia Iranica: Calendars ii. In the Islamic period',
    'https://www.iranicaonline.org/?p=64739',
  ],
  [
    'Robert H. van Gent, Utrecht University: The Arabian Calendar and Early Islam',
    'https://webspace.science.uu.nl/~gent0113/islam/islam_tabcal_early_islam.htm',
  ],
  [
    'Islamic Awareness: PERF No. 558',
    'https://www.islamic-awareness.org/history/islam/papyri/perf558',
  ],
] as const;
