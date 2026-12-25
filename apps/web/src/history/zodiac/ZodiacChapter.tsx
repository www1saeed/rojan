import { useState } from 'react';
import { engine } from '../../calendar';
import { useApp } from '../../context';
import { Chapter } from '../../science/Book';
import { newYearDay } from '../../science/new-year/model';
import { useScience } from '../../science/use-science';
import { Picture } from '../Picture';
import { constellationAt, dayOf, passage, signAt, SIGNS, sunOn } from './model';
import { Sky } from './Sky';
import { TEXTS } from './texts';

const FROM = -2000;
const TO = 3000;

/** What the signs of the zodiac have to do with the solar months, and with the stars. */
export function ZodiacChapter() {
  const { today } = useApp();
  const { l10n, text, solar, gregorian } = useScience(TEXTS);
  const { year } = engine.fromDayNumber(today, 'solar-hijri');
  const { year: now } = engine.fromDayNumber(today, 'gregorian');
  const first = newYearDay(year);
  const days = newYearDay(year + 1) - first;
  const [day, setDay] = useState(today);
  const [epoch, setEpoch] = useState(now);

  const longitude = sunOn(day);
  const sign = text(signAt(longitude));
  const constellation = constellationAt(longitude, epoch);
  const epochName = epoch <= 0 ? text('bce', { n: 1 - epoch }) : l10n.number(epoch);
  const verdict = text(epoch === now ? 'verdict' : 'verdictThen', {
    day: solar(day),
    epoch: epochName,
    sign,
    stars: text(constellation),
  });
  /** The equinox can be on the last day of the year before. */
  const entry = (value: number) => {
    const date = engine.fromDayNumber(value, 'solar-hijri');
    return date.year === year ? solar(value) : l10n.date(date);
  };
  const passing = passage(year);
  const longest = Math.max(...passing.map(({ length }) => length));
  return (
    <Chapter
      id="zodiac"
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
        <h2>{text('skyTitle')}</h2>
        <p>{text('skyText')}</p>
        <div className="sky sun">
          <p className="orbit-date">
            <strong>{solar(day)}</strong>
            {epoch === now && <span>{gregorian(day)}</span>}
          </p>
          <Sky
            longitude={longitude}
            year={epoch}
            label={verdict}
            onTurn={(degrees) =>
              setDay((old) => first + ((((old - first + degrees) % days) + days) % days))
            }
          />
          <p className="zodiac-key">
            <span>{text('above')}</span>
            <span>{text('below')}</span>
          </p>
          <div className="sun-sliders">
            <label>
              <span>{text('day')}</span>
              <input
                type="range"
                min={0}
                max={days - 1}
                value={day - first}
                aria-valuetext={solar(day)}
                onChange={(e) => setDay(first + Number(e.target.value))}
              />
            </label>
            <label>
              <span>
                {text('epoch')}: <b>{epochName}</b>
              </span>
              <input
                type="range"
                min={FROM}
                max={TO}
                step={10}
                value={epoch}
                aria-valuetext={epochName}
                onChange={(e) => setEpoch(Number(e.target.value))}
              />
            </label>
          </div>
          <div className="orbit-controls">
            <button type="button" onClick={() => setDay(first)}>
              {text('nowruz')}
            </button>
            <button type="button" onClick={() => setDay(today)}>
              {text('today')}
            </button>
            <button type="button" onClick={() => setEpoch(-100)}>
              {text('then')}
            </button>
            <button type="button" onClick={() => setEpoch(now)}>
              {text('now')}
            </button>
          </div>
        </div>
        <p className="verdict" aria-live="polite">
          {verdict}
        </p>
      </section>

      <section>
        <h2>{text('monthsTitle')}</h2>
        <p>{text('monthsText')}</p>
        <div className="with-picture">
          <div className="panel table-wide">
            <table>
              <thead>
                <tr>
                  <th scope="col">{text('month')}</th>
                  <th scope="col">{text('sign')}</th>
                  <th scope="col">{text('enters', { year })}</th>
                </tr>
              </thead>
              <tbody>
                {SIGNS.map((id, i) => (
                  <tr key={id}>
                    <th scope="row">{l10n.monthName('solar-hijri', i + 1)}</th>
                    <td>{l10n.locale === 'fa' ? text(id) : `${ARABIC[i]!} (${text(id)})`}</td>
                    <td>{entry(dayOf(i * 30, year))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Picture id="leo" alt={text('leoAlt')} caption={text('leoCaption')} />
        </div>
        <p>{text('monthsNote')}</p>
      </section>

      <section>
        <h2>{text('shiftTitle')}</h2>
        <p>{text('shiftText')}</p>
        <p>{text('starsText')}</p>
        <div className="panel table-wide">
          <table>
            <thead>
              <tr>
                <th scope="col">{text('stars')}</th>
                <th scope="col">{text('enters', { year })}</th>
                <th scope="col">{text('days')}</th>
              </tr>
            </thead>
            <tbody>
              {passing.map(({ id, day: start, length }) => (
                <tr key={id}>
                  <th scope="row">{text(id)}</th>
                  <td>{solar(start)}</td>
                  <td className="bar-cell">
                    <span className="bar" style={{ inlineSize: `${(length / longest) * 70}%` }} />
                    {l10n.number(length)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </Chapter>
  );
}

const ARABIC = [
  'Hamal',
  'Sawr',
  'Jawza',
  'Saratan',
  'Asad',
  'Sunbula',
  'Mizan',
  'Aqrab',
  'Qaws',
  'Jady',
  'Dalw',
  'Hut',
];
const LINKS = [
  [
    'International Astronomical Union: The Constellations',
    'https://iauarchive.eso.org/public/themes/constellations/',
  ],
  [
    'Encyclopaedia Iranica: Calendars ii. In the Islamic period',
    'https://www.iranicaonline.org/?p=64739',
  ],
  ['d3-celestial, Olaf Frohn (BSD-3-Clause)', 'https://github.com/ofrohn/d3-celestial'],
] as const;
