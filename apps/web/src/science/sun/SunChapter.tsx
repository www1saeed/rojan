import {
  PRAYER_METHODS,
  prayerAngles,
  prayerTimes,
  type PrayerMethod,
  type PrayerName,
} from '@rojan/prayer-times';
import { useState } from 'react';
import { engine } from '../../calendar';
import { useApp } from '../../context';
import { placeName } from '../../place-name';
import { Chapter, Workings } from '../Chapter';
import { newYearDay } from '../new-year/model';
import { useScience } from '../use-science';
import { altitudeOf, compare, dawnBy, EXAMPLES, sunDay, TEHRAN } from './model';
import { Shadow } from './Shadow';
import { ShortNights } from './ShortNights';
import { SunArc } from './SunArc';
import { TEXTS } from './texts';

/** Length of a full bar in minutes; only in the north, dawn can be longer. */
const LONG_DAWN = 180;

/** What a prayer time has to do with the position of the sun. */
export function SunChapter() {
  const { today, settings } = useApp();
  const { l10n, text, decimal, clock, solar, gregorian } = useScience(TEXTS);
  const own = settings.prayerPlace;
  const places = own ? [own, ...EXAMPLES] : EXAMPLES;
  const [placeIndex, setPlaceIndex] = useState(own ? 0 : EXAMPLES.indexOf(TEHRAN));
  const [method, setMethod] = useState<PrayerMethod>(settings.prayerMethod);
  const [day, setDay] = useState(today);
  const [minute, setMinute] = useState(900);
  const place = places[placeIndex]!;

  const { year } = engine.fromDayNumber(today, 'solar-hijri');
  const first = newYearDay(year);
  const sun = sunDay(day, place);
  const times = prayerTimes(
    engine.fromDayNumber(day, 'gregorian'),
    place,
    method,
    settings.nightRule,
  );
  const angles = prayerAngles(method);
  const altitude = altitudeOf(sun.start, minute, place);
  // The middle of the night can be after midnight. In the drawing it is then on the left.
  const marks = times.map(({ name, at }) => {
    const within = ((((at - sun.start) / 60_000) % 1440) + 1440) % 1440;
    return { key: name, minute: within, altitude: altitudeOf(sun.start, within, place) };
  });
  const at = (name: PrayerName) => times.find((time) => time.name === name)?.at;
  const rise = at('sunrise');
  const set = at('sunset') ?? at('maghrib');
  const daylight = rise && set ? Math.round((set - rise) / 60_000) : undefined;
  const angle = (value: number) => decimal(value, value % 1 ? 1 : 0);
  const meaning = (name: PrayerName, limited: boolean): string => {
    const depth = name === 'fajr' ? angles.fajr : name === 'isha' ? angles.isha : angles.maghrib;
    if (limited && depth) return text('bounded', { n: angle(depth) });
    if (name === 'fajr') return text('fajr', { n: angle(angles.fajr) });
    if (name === 'maghrib')
      return angles.maghrib
        ? text('maghrib', { n: angle(angles.maghrib) })
        : text('maghrib.sunset');
    if (name === 'isha')
      return angles.isha
        ? text('isha', { n: angle(angles.isha) })
        : text('isha.interval', { n: angles.ishaInterval ?? 0 });
    return text(name);
  };
  const dawn = dawnBy(day, place, sun.noon, angles.fajr);
  const rows = compare(day, place, settings.nightRule);
  const longest = Math.max(LONG_DAWN, ...rows.map(({ morning }) => morning));
  const inDay = (value: number) => clock(((Math.round(value) % 1440) + 1440) % 1440);
  return (
    <Chapter id="sun" lead={text('lead')} sources={text('sources')}>
      <section>
        <h2>{text('arcTitle')}</h2>
        <p>{text('arcText')}</p>
        <div className="fields">
          <label>
            {text('place')}
            <select value={placeIndex} onChange={(e) => setPlaceIndex(Number(e.target.value))}>
              {places.map((item, i) => (
                <option key={i} value={i}>
                  {item === own
                    ? text('own', { name: placeName(item, l10n) })
                    : placeName(item, l10n)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {l10n.text('prayer.method')}
            <select value={method} onChange={(e) => setMethod(e.target.value as PrayerMethod)}>
              {PRAYER_METHODS.map((name) => (
                <option key={name} value={name}>
                  {l10n.text(`prayer.method.${name}`)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="sky sun">
          <p className="orbit-date">
            <strong>{solar(day)}</strong>
            <span>{gregorian(day)}</span>
          </p>
          <SunArc
            sun={sun}
            minute={minute}
            altitude={altitude}
            angles={[angles.fajr, angles.maghrib, angles.isha].filter(
              (value) => value !== undefined,
            )}
            marks={marks}
            onMinute={setMinute}
          />
          <div className="sun-sliders">
            <label>
              <span>
                {text('timeOfDay')}: <b>{clock(minute)}</b>
              </span>
              <input
                type="range"
                min={0}
                max={1439}
                value={Math.round(minute)}
                aria-valuetext={clock(minute)}
                onChange={(e) => setMinute(Number(e.target.value))}
              />
            </label>
            <label>
              <span>{text('dayOfYear')}</span>
              <input
                type="range"
                min={1}
                max={newYearDay(year + 1) - first}
                value={day - first + 1}
                aria-valuetext={solar(day)}
                onChange={(e) => setDay(first + Number(e.target.value) - 1)}
              />
            </label>
          </div>
          <dl className="readings">
            <div>
              <dt>{text('height')}</dt>
              <dd>
                {text(altitude < 0 ? 'below' : 'above', { n: decimal(Math.abs(altitude), 1) })}
              </dd>
            </div>
            <div>
              <dt>{text('highest')}</dt>
              <dd>
                {inDay(sun.noon)} ({decimal(sun.highest, 0)}°)
              </dd>
            </div>
            {daylight !== undefined && (
              <div>
                <dt>{text('length')}</dt>
                <dd>{text('hours', { h: Math.floor(daylight / 60), m: daylight % 60 })}</dd>
              </div>
            )}
          </dl>
        </div>
        <h3>{text('meaning')}</h3>
        {times.length > 0 ? (
          <ul className="sun-times">
            {times.map((time, i) => (
              <li key={time.name}>
                <button
                  type="button"
                  aria-pressed={Math.round(marks[i]!.minute) === Math.round(minute)}
                  onClick={() => setMinute(marks[i]!.minute)}
                >
                  <b>{l10n.number(time.time)}</b> {l10n.text(`prayer.${time.name}`)}
                  {time.limited && '*'}
                </button>
                <span>{meaning(time.name, time.limited)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p>{text('noTimes')}</p>
        )}
        {times.some(({ limited }) => limited) && <p className="hint">* {text('limited')}</p>}
        <Workings title={text('workings')}>
          <ol className="steps">
            <li>
              <b dir="ltr">{decimal(dawn.declination, 1).replace('-', '−')}°</b>{' '}
              {text('workDeclination')}
            </li>
            <li>
              <b>{inDay(sun.noon)}</b> {text('workNoon')}
            </li>
            {dawn.minute === undefined ? (
              <li>{text('workNone', { angle: angle(angles.fajr) })}</li>
            ) : (
              <>
                <li>
                  <b>{decimal(dawn.hourAngle, 1)}°</b>{' '}
                  {text('workAngle', {
                    angle: angle(angles.fajr),
                    latitude: decimal(place.latitude, 1).replace('-', '−'),
                  })}
                </li>
                <li>
                  <b>{inDay(dawn.minute)}</b>{' '}
                  {text('workDawn', { n: Math.round(4 * dawn.hourAngle) })}
                </li>
              </>
            )}
          </ol>
        </Workings>
      </section>

      <section>
        <h2>{text('shadowTitle')}</h2>
        <p>{text('shadowText')}</p>
        <div className="panel">
          <Shadow altitude={altitude} highest={sun.highest} />
          <label className="slider">
            <span>
              {text('timeOfDay')}: <b>{clock(minute)}</b>
            </span>
            <input
              type="range"
              min={0}
              max={1439}
              value={Math.round(minute)}
              aria-valuetext={clock(minute)}
              onChange={(e) => setMinute(Number(e.target.value))}
            />
          </label>
        </div>
        <p>{text('shadowNote')}</p>
      </section>

      <section>
        <h2>{text('compareTitle')}</h2>
        <p>{text('compareText')}</p>
        <div className="panel">
          <p className="hint">
            {placeName(place, l10n)}
            {l10n.text('list.separator')}
            {gregorian(day)}
          </p>
          {rows.length > 0 ? (
            <ul className="methods">
              {rows.map((row) => (
                <li key={row.method} data-chosen={row.method === method || undefined}>
                  <span>
                    {l10n.text(`prayer.method.${row.method}`)} ({angle(row.angle)}°)
                  </span>
                  <b>
                    {text('minutes', { n: row.morning })}
                    {row.limited && '*'}
                  </b>
                  <svg width="100%" height="10" aria-hidden="true">
                    <rect width={`${(row.morning / longest) * 100}%`} height="10" rx="4" />
                  </svg>
                  <small>
                    {text('evening', {
                      name: l10n.text(`prayer.${row.eveningName}`),
                      n: row.evening,
                    })}
                  </small>
                </li>
              ))}
            </ul>
          ) : (
            <p>{text('noTimes')}</p>
          )}
          {rows.some(({ limited }) => limited) && <p className="hint">* {text('limited')}</p>}
        </div>
        <p>{text('neutral')}</p>
      </section>

      <section>
        <h2>{text('northTitle')}</h2>
        <p>{text('northText')}</p>
        <div className="panel">
          <ShortNights today={today} angle={angles.fajr} />
        </div>
        <p>{text('rules')}</p>
      </section>
    </Chapter>
  );
}
