import { platform } from '@platform';
import type { DayNumber } from '@rojan/calendar-core';
import type { Place } from '@rojan/prayer-times';
import { Gift, MapPin, MoonStar, Printer, Share2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { engine } from '../calendar';
import { openCards } from '../cards/handover';
import { Choice } from '../Choice';
import { CitySearch } from '../CitySearch';
import { useApp } from '../context';
import { useFiles } from '../files';
import { remaining } from '../nowruz/model';
import { COUNTS, useNow } from '../nowruz/use-now';
import { PanelTitle } from '../PanelTitle';
import { to } from '../pages/addresses';
import { placeName } from '../place-name';
import { useScience } from '../science/use-science';
import '../science/sky.css';
import { IMSAK_MINUTES } from '../settings';
import { fastingDays, nextMeal, ramadanAt, type FastingDay } from './model';
import { drawTable } from './picture';
import './ramadan.css';
import { FastingReminders } from './FastingReminders';
import { TEXTS } from './texts';

const TEHRAN: Place = {
  names: { fa: 'تهران', en: 'Tehran', de: 'Teheran' },
  latitude: 35.6892,
  longitude: 51.389,
  zone: 'Asia/Tehran',
};

/** When Ramadan begins, and when the fast begins and ends on each of its days. */
export default function RamadanView() {
  const { l10n, l10nFor, settings, today, changeSettings } = useApp();
  const { text } = useScience(TEXTS);
  const { shareImage, save, problem } = useFiles();
  const [chosen, setChosen] = useState<Place>();
  const [message, setMessage] = useState<'shared' | 'failed'>();
  const { prayerMethod: method, nightRule: rule, prayerPlace, imsak, primary } = settings;
  const place = chosen ?? prayerPlace ?? TEHRAN;
  const ramadan = useMemo(() => ramadanAt(today), [today]);
  const days = useMemo(
    () => fastingDays(ramadan, { place, method, rule, imsak }),
    [ramadan, place, method, rule, imsak],
  );
  const eid = ramadan.first + ramadan.length;
  const certain =
    ramadan.status === 'official' && engine.fromDayNumber(eid, 'lunar-hijri').status === 'official';
  const title = text('title', { year: ramadan.year });

  const dated = (day: DayNumber) => ({
    weekday: l10n.weekday(engine.weekday(day)),
    date: l10nFor(primary).date(engine.fromDayNumber(day, primary)),
  });
  const short = (day: DayNumber) =>
    `${l10n.weekday(engine.weekday(day))}${l10n.locale === 'fa' ? '' : ','} ${l10nFor(primary).dayAndMonth(engine.fromDayNumber(day, primary))}`;
  const clocks = useMemo(
    () =>
      new Intl.DateTimeFormat('en-GB', {
        timeZone: place.zone,
        hour: '2-digit',
        minute: '2-digit',
      }),
    [place.zone],
  );
  const clock = (at: number | undefined) =>
    at === undefined ? '–' : l10n.number(clocks.format(at));
  const lengthOf = ({ sahar, iftar }: FastingDay) => {
    if (sahar === undefined || iftar === undefined) return '–';
    const minutes = Math.round((iftar - sahar) / 60_000);
    return text('hours', {
      hours: Math.floor(minutes / 60),
      minutes: l10n.number(String(minutes % 60).padStart(2, '0')),
    });
  };
  const anyQadr = days.some(({ qadr }) => qadr);
  const heading = text('place', { place: placeName(place, l10n) });

  const share = async () => {
    setMessage(undefined);
    try {
      await document.fonts.ready;
      const canvas = drawTable({
        title,
        place: heading,
        head: [text('number'), text('date'), text('end'), text('meal')],
        rows: days.map((item) => ({
          cells: [
            l10n.number(item.number),
            short(item.day) + (item.qadr ? ` · ${text('qadr')}` : ''),
            clock(item.sahar),
            clock(item.iftar),
          ],
          marked: item.qadr,
        })),
        notes: [...(certain ? [] : [text('expected')]), text('hint'), 'rojan.1irani.com'],
        rtl: l10n.locale === 'fa',
      });
      const data = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
      if (!data) throw new Error('No picture');
      const file = { name: `ramadan-${ramadan.year}.png`, type: 'image/png', data } as const;
      if (shareImage) shareImage(file);
      else {
        save(file);
        setMessage('shared');
      }
    } catch {
      setMessage('failed');
    }
  };

  return (
    <article className="ramadan">
      <section className="sky nowruz-hero">
        <h1>{title}</h1>
        {COUNTS && <Countdown first={ramadan.first} days={days} />}
        <p>{text('lead')}</p>
      </section>
      <section className="panel">
        <PanelTitle icon={MoonStar}>{text('begins', dated(ramadan.first))}</PanelTitle>
        <p>{text('eid', dated(eid))}</p>
        <p className="hint">{text(certain ? 'official' : 'expected')}</p>
        <button
          type="button"
          onClick={() => openCards({ occasion: 'ramadan' }, l10n.locale)}
          className="ramadan-card"
        >
          <Gift size={18} aria-hidden="true" />
          {text('card')}
        </button>
      </section>
      <section className="panel ramadan-choice">
        {!chosen && !prayerPlace && <p>{text('example')}</p>}
        <h2>{text('other')}</h2>
        <CitySearch
          onFound={({ names, latitude, longitude, zone }) =>
            setChosen({ names, latitude, longitude, zone })
          }
        />
        <Choice
          label={text('margin')}
          value={imsak}
          options={IMSAK_MINUTES}
          name={(minutes) => (minutes === 0 ? text('margin.0') : text('margin.some', { minutes }))}
          onChange={(next) => changeSettings({ imsak: next })}
        />
        <p className="hint">{text('marginHint')}</p>
        <p className="hint">
          {text('method', { method: l10n.text(`prayer.method.${method}`) })}{' '}
          <a href={to('settings', l10n.locale)}>{text('settings')}</a>
        </p>
      </section>
      <FastingReminders />
      <section className="panel ramadan-table">
        <p className="ramadan-title" aria-hidden="true">
          {title}
        </p>
        <PanelTitle icon={MapPin}>{heading}</PanelTitle>
        <div className="card-actions">
          <button type="button" className="primary" onClick={() => void share()}>
            <Share2 size={18} aria-hidden="true" />
            {text('share')}
          </button>
          <button
            type="button"
            onClick={() => platform.print(title).catch(() => setMessage('failed'))}
          >
            <Printer size={18} aria-hidden="true" />
            {text('print')}
          </button>
        </div>
        <p role="status">{message === 'shared' && text('shared')}</p>
        <p role="alert" className="error">
          {message === 'failed' ? text('failed') : problem}
        </p>
        <table>
          <caption className="visually-hidden">{heading}</caption>
          <thead>
            <tr>
              <th scope="col">{text('number')}</th>
              <th scope="col">{text('date')}</th>
              <th scope="col">{text('end')}</th>
              <th scope="col">{text('meal')}</th>
              <th scope="col" className="ramadan-length">
                {text('length')}
              </th>
            </tr>
          </thead>
          <tbody>
            {days.map((item) => (
              <tr
                key={item.day}
                data-qadr={item.qadr || undefined}
                aria-current={item.day === today ? 'date' : undefined}
              >
                <th scope="row">{l10n.number(item.number)}</th>
                <td>
                  {short(item.day)}
                  {item.day === today && <span className="chip">{text('today')}</span>}
                  {item.qadr && <span className="chip">{text('qadr')}</span>}
                </td>
                <td>{clock(item.sahar)}</td>
                <td>{clock(item.iftar)}</td>
                <td className="ramadan-length">{lengthOf(item)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {days.some(({ sahar }) => sahar === undefined) && <p className="notice">{text('none')}</p>}
        <p className="hint">{text('hint')}</p>
        {anyQadr && <p className="hint">{text('qadrHint')}</p>}
        {!certain && <p className="hint ramadan-printed">{text('expected')}</p>}
      </section>
    </article>
  );
}

function Countdown({ first, days }: { first: DayNumber; days: readonly FastingDay[] }) {
  const { today } = useApp();
  const { l10n, text } = useScience(TEXTS);
  const now = useNow();
  const left = first - today;
  if (left > 1) {
    return (
      <p className="greeting">
        <strong>{text('days', { days: left })}</strong> {text('until')}
      </p>
    );
  }
  const next = nextMeal(days, now);
  const time = next && remaining(now, next.at);
  return (
    <>
      <p className="greeting">{text(left === 1 ? 'tomorrow' : 'blessed')}</p>
      {next && time && (
        <p className="ramadan-meal">
          <strong role="timer">
            {l10n.number(
              [time.days * 24 + time.hours, time.minutes, time.seconds]
                .map((value) => String(value).padStart(2, '0'))
                .join(':'),
            )}
          </strong>{' '}
          {text(next.kind)}
        </p>
      )}
    </>
  );
}
