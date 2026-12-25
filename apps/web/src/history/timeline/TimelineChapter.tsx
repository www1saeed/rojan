import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef, useState } from 'react';
import { engine } from '../../calendar';
import { useApp } from '../../context';
import { IconButton } from '../../IconButton';
import { Chapter } from '../../science/Book';
import { newYearDay } from '../../science/new-year/model';
import { useScience } from '../../science/use-science';
import { Picture } from '../Picture';
import { eras, placeOf, STATIONS } from './model';
import { TEXTS } from './texts';
import { to } from '../../pages/addresses';

const CENTURIES = [-500, 0, 500, 1000, 1500, 2000];

/** Stations of the Iranian calendars, and one year in all their eras. */
export function TimelineChapter() {
  const { today } = useApp();
  const { l10n, text } = useScience(TEXTS);
  const { first, last } = engine.yearRange('solar-hijri');
  const { year: current } = engine.fromDayNumber(today, 'solar-hijri');
  const [year, setYear] = useState(current);
  const [shown, setShown] = useState(0);
  const track = useRef<HTMLOListElement>(null);
  /** The station to which the cards are moving after a click. */
  const target = useRef<number>(undefined);
  const byHand = () => {
    target.current = undefined;
  };
  const [Back, Forward] =
    l10n.locale === 'fa' ? [ChevronRight, ChevronLeft] : [ChevronLeft, ChevronRight];

  const name = (value: number) =>
    value < 0 ? text('bce', { n: -value }) : l10n.number(value === 0 ? 1 : value);
  const go = (index: number) => {
    const item = track.current?.children[index];
    if (!item) return;
    setShown(index);
    target.current = index;
    item.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'nearest',
      inline: 'center',
    });
  };
  /** The card that is nearest to the middle is the one of the line above. */
  const follow = () => {
    const box = track.current?.getBoundingClientRect();
    if (!track.current || !box) return;
    const middle = box.left + box.width / 2;
    const apart = [...track.current.children].map((item) => {
      const { left, width } = item.getBoundingClientRect();
      return Math.abs(left + width / 2 - middle);
    });
    const nearest = apart.indexOf(Math.min(...apart));
    if (nearest === target.current) target.current = undefined;
    if (target.current === undefined) setShown(nearest);
  };

  const era = eras(year, newYearDay(year));
  const counts = [
    ['solar', l10n.number(year)],
    ['gregorian', l10n.number(era.gregorian)],
    ['shahanshahi', l10n.number(era.shahanshahi)],
    ['jalali', l10n.number(era.jalali)],
    ['yazdegerdi', l10n.number(era.yazdegerdi)],
    ['animal', text(era.animal)],
  ] as const;
  return (
    <Chapter
      id="timeline"
      lead={text('lead')}
      sources={
        <>
          <p>{text('sources')}</p>
          <ul>
            {(['64738', '64739', '64740'] as const).map((page) => (
              <li key={page}>
                <a
                  href={`https://www.iranicaonline.org/?p=${page}`}
                  target="_blank"
                  rel="noreferrer"
                  dir="ltr"
                  lang="en"
                >
                  Encyclopaedia Iranica, {IRANICA[page]}
                </a>
              </li>
            ))}
          </ul>
        </>
      }
    >
      <section>
        <h2>{text('stations')}</h2>
        <p>{text('stationsText')}</p>
        <div className="sky past">
          <div className="time-head">
            <IconButton
              icon={Back}
              label={text('earlier')}
              disabled={shown === 0}
              onClick={() => go(shown - 1)}
            />
            <strong aria-live="polite">{text(`${STATIONS[shown]!.id}.when`)}</strong>
            <IconButton
              icon={Forward}
              label={text('later')}
              disabled={shown === STATIONS.length - 1}
              onClick={() => go(shown + 1)}
            />
          </div>
          {/* True to scale; it only shows where the card below belongs. */}
          <div className="time-line" aria-hidden="true">
            {CENTURIES.map((value) => (
              <span
                key={value}
                className="time-tick"
                style={{ insetInlineStart: `${placeOf(value) * 100}%` }}
              >
                {name(value)}
              </span>
            ))}
            {STATIONS.map((station, i) => (
              <span
                key={station.id}
                className="time-dot"
                data-now={i === shown || undefined}
                style={{ insetInlineStart: `${placeOf(station.year) * 100}%` }}
                onClick={() => go(i)}
              />
            ))}
          </div>
          <ol
            ref={track}
            className="stations"
            tabIndex={0}
            aria-label={text('stations')}
            onScroll={follow}
            onPointerDown={byHand}
            onWheel={byHand}
            onKeyDown={byHand}
          >
            {STATIONS.map((station) => (
              <li key={station.id}>
                {'image' in station ? (
                  <Picture
                    id={station.image}
                    alt={text(`${station.id}.alt`)}
                    caption={text(`${station.id}.caption`)}
                  />
                ) : (
                  <p className="station-figure">
                    <b>{text(`${station.id}.figure`)}</b>
                    <span>{text(`${station.id}.caption`)}</span>
                  </p>
                )}
                <p className="station-when">{text(`${station.id}.when`)}</p>
                <h3>{text(`${station.id}.title`)}</h3>
                <p>{text(`${station.id}.text`)}</p>
              </li>
            ))}
          </ol>
        </div>
        <p>{text('today')}</p>
        <p>
          <a href={to('science/new-year', l10n.locale)}>{text('todayLink')}</a>
        </p>
      </section>

      <section>
        <h2>{text('erasTitle')}</h2>
        <p>{text('erasText')}</p>
        <div className="panel">
          <div className="year-choice">
            <strong>{l10n.number(year)}</strong>
            <input
              type="range"
              min={first}
              max={last}
              value={year}
              aria-label={text('year')}
              aria-valuetext={l10n.number(year)}
              onChange={(e) => setYear(Number(e.target.value))}
            />
          </div>
          <dl className="eras" aria-live="polite">
            {counts.map(([key, value]) => (
              <div key={key}>
                <dt>{text(`era.${key}`)}</dt>
                <dd>{value}</dd>
                <dd className="hint">{text(`era.${key}.about`)}</dd>
              </div>
            ))}
          </dl>
          <p>{text('wander', { year, day: era.yazdegerdiDay, other: era.yazdegerdi })}</p>
        </div>
      </section>
    </Chapter>
  );
}

const IRANICA = {
  '64738': 'Calendars i. Pre-Islamic calendars',
  '64739': 'Calendars ii. In the Islamic period',
  '64740': 'Calendars iii. Afghan calendars',
} as const;
