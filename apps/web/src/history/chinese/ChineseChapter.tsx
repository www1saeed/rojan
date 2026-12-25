import { useState } from 'react';
import { engine } from '../../calendar';
import { useApp } from '../../context';
import { Chapter } from '../../science/Book';
import { newYearDay } from '../../science/new-year/model';
import { useScience } from '../../science/use-science';
import { Picture } from '../Picture';
import { ANIMALS, type Animal } from '../timeline/model';
import { chineseYear, FIRST_YEAR, LAST_YEAR } from './model';
import { Months } from './Months';
import { NewYears } from './NewYears';
import { TEXTS } from './texts';

/** Months by the moon and years by the sun, and what connects them with the Iranian calendar. */
export function ChineseChapter() {
  const { today } = useApp();
  const { l10n, text, gregorian } = useScience(TEXTS);
  const { year: current } = engine.fromDayNumber(today, 'gregorian');
  const [year, setYear] = useState(current);
  const chinese = chineseYear(year);
  const animal = ANIMALS[(year + 8) % 12]!;
  const days = chinese.end - chinese.start;
  const nowruz = newYearDay(year - 621);
  const verdict = `${text('verdict', { year, animal: text(animal), start: gregorian(chinese.start), days })} ${
    chinese.leap ? text('hasLeap', { n: chinese.leap }) : text('noLeap')
  }`;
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
      id="chinese"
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
        <h2>{text('monthsTitle')}</h2>
        <p>{text('monthsText')}</p>
        <p>{text('leapText')}</p>
        <div className="sky sun">
          {choice}
          <Months year={chinese} label={verdict} />
          <p className="zodiac-key">
            <span>{text('above')}</span>
            <span>{text('below')}</span>
          </p>
          <div className="orbit-controls">
            {[2025, 2026, 2033].map((value) => (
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
        {year === 2033 && <p>{text('year2033')}</p>}
      </section>

      <section>
        <h2>{text('newYearTitle')}</h2>
        <p>{text('newYearText')}</p>
        <div className="panel">
          {choice}
          <NewYears year={year} onYear={setYear} />
          <p className="verdict">
            {text('distance', { year, start: gregorian(chinese.start), n: nowruz - chinese.start })}
          </p>
        </div>
      </section>

      <section>
        <h2>{text('animalsTitle')}</h2>
        <p>{text('animalsText')}</p>
        <ul className="animals">
          {ANIMALS.map((id, i) => {
            const own = isOther(id) && text(`${id}.iran`);
            return (
              <li key={id} data-now={id === animal || undefined}>
                <span>{l10n.number(i + 1)}</span>
                <strong>{text(id)}</strong>
                {own && <small>{own}</small>}
              </li>
            );
          })}
        </ul>
        <p>
          {text('animalsYear', {
            animal: text(animal),
            start: gregorian(chinese.start),
            nowruz: gregorian(nowruz),
          })}
        </p>
      </section>

      <section>
        <h2>{text('pastTitle')}</h2>
        <div className="with-picture">
          <div className="prose">
            <p>{text('past1')}</p>
            <p>{text('past2')}</p>
            <p>{text('past3')}</p>
          </div>
          <Picture id="susong" alt={text('clockAlt')} caption={text('clockCaption')} />
        </div>
      </section>
    </Chapter>
  );
}

/** Animals that have another name in the Persian cycle than in the Chinese one. */
const OTHERS = ['tiger', 'dragon', 'sheep', 'rooster'] as const;
const isOther = (id: Animal): id is (typeof OTHERS)[number] =>
  (OTHERS as readonly Animal[]).includes(id);

const LINKS = [
  [
    'Helmer Aslaksen: The Mathematics of the Chinese Calendar (2010)',
    'https://gwern.net/doc/science/2010-aslaksen.pdf',
  ],
  [
    'Hong Kong Observatory: Gregorian-Lunar Calendar Conversion Table',
    'https://www.hko.gov.hk/en/gts/time/conversion.htm',
  ],
  [
    'Encyclopaedia Iranica: Calendars ii. In the Islamic period',
    'https://www.iranicaonline.org/?p=64739',
  ],
] as const;
