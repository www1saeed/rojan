import type { DayNumber } from '@rojan/calendar-core';
import { useState } from 'react';
import { useApp } from '../../context';
import { Chapter } from '../../science/Book';
import { useScience } from '../../science/use-science';
import { gregorianDate } from '../dates';
import { Picture } from '../Picture';
import { DAYS, END, mayaDate, MONTHS, ROUND, START, UNITS } from './model';
import { Numeral } from './Numeral';
import { TEXTS } from './texts';
import { Wheels } from './Wheels';
import { to } from '../../pages/addresses';

/** The last day of the 13th bak'tun, and a victory that is carved in a lintel in Tikal. */
const EXAMPLES = { end2012: START + 13 * 144_000, tikal: START + 1_390_838, start: START } as const;
const STEPS = [-20, -1, 1, 20] as const;

/** Counts of days that turn into each other, far away from Iran and yet with familiar numbers. */
export function MayaChapter() {
  const { today, l10nFor } = useApp();
  const { l10n, text } = useScience(TEXTS);
  const [day, setDay] = useState(today);
  const date = mayaDate(day);
  const written = (value: DayNumber) => {
    const { year, ...rest } = gregorianDate(value);
    const names = l10nFor('gregorian');
    return year > 0
      ? names.date({ ...rest, year })
      : `${names.dayAndMonth({ ...rest, year })} ${text('bce', { n: names.number(1 - year) })}`;
  };
  // The names are written from left to right in every language.
  const own = (value: string) => `\u2066${value}\u2069`;
  const names = `${date.number} ${DAYS[date.name]!} ${date.day} ${MONTHS[date.month]!}`;
  const verdict = text('verdict', {
    date: written(day),
    count: own(l10n.number(date.count.join('.'))),
    names: own(l10n.number(names)),
  });
  return (
    <Chapter
      id="maya"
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
        <h2>{text('wheelsTitle')}</h2>
        <p>{text('wheelsText1')}</p>
        <p>{text('wheelsText2')}</p>
        <div className="sky sun">
          <p className="orbit-date">{written(day)}</p>
          <Wheels date={date} label={verdict} />
          <div className="orbit-controls">
            {STEPS.map((step) => (
              <button
                key={step}
                type="button"
                disabled={day + step < START || day + step > END}
                onClick={() => setDay(day + step)}
              >
                {text(step < 0 ? 'back' : 'forward', { n: Math.abs(step) })}
              </button>
            ))}
          </div>
          <div className="orbit-controls">
            <button type="button" aria-pressed={day === today} onClick={() => setDay(today)}>
              {l10n.text('nav.today')}
            </button>
            {(['end2012', 'tikal', 'start'] as const).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={day === EXAMPLES[id]}
                onClick={() => setDay(EXAMPLES[id])}
              >
                {text(id)}
              </button>
            ))}
          </div>
        </div>
        <p className="verdict" aria-live="polite">
          {verdict}
        </p>
        {day === EXAMPLES.tikal && <p>{text('tikalText')}</p>}
        {day + ROUND <= END && <p>{text('again', { date: written(day + ROUND) })}</p>}
      </section>

      <section>
        <h2>{text('countTitle')}</h2>
        <p>{text('countText')}</p>
        <ol className="long-count" dir="ltr">
          {UNITS.map(([unit, size], i) => (
            <li key={unit}>
              <Numeral value={date.count[i]!} />
              <strong>{l10n.number(date.count[i]!)}</strong>
              <span lang="yua">{unit}</span>
              <small dir="auto">{size === 1 ? text('oneDay') : text('days', { n: size })}</small>
            </li>
          ))}
        </ol>
        <p className="hint">{text('numerals')}</p>
      </section>

      <section>
        <h2>{text('yearTitle')}</h2>
        <div className="with-picture">
          <div className="prose">
            <p>{text('year1')}</p>
            <p>{text('year2')}</p>
            <p>
              <a href={to('history/timeline', l10n.locale)}>{text('yearLink')}</a>
            </p>
          </div>
          <Picture id="dresden" alt={text('codexAlt')} caption={text('codexCaption')} />
        </div>
      </section>

      <section>
        <h2>{text('endTitle')}</h2>
        <p>{text('end1')}</p>
        <p>{text('end2')}</p>
      </section>

      <section>
        <h2>{text('linkTitle')}</h2>
        <p>{text('link1')}</p>
        <p>{text('link2')}</p>
      </section>
    </Chapter>
  );
}

const LINKS = [
  [
    'Simon Martin, Penn Museum: Maya Calendars (2012)',
    'https://www.penn.museum/sites/expedition/maya-calendars/',
  ],
  [
    'Kennett and others: Correlating the Ancient Maya and Modern European Calendars with High-Precision AMS 14C Dating (2013)',
    'https://www.nature.com/articles/srep01597',
  ],
] as const;
