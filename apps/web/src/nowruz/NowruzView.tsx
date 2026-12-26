import type { DayNumber } from '@rojan/calendar-core';
import { bundledData } from '@rojan/calendar-data';
import { BellRing, CalendarRange, Check, Download, Globe2 } from 'lucide-react';
import { useState } from 'react';
import { calendarFile } from '../calendar-file';
import { engine } from '../calendar';
import { CitySearch } from '../CitySearch';
import { useApp } from '../context';
import { useFiles } from '../files';
import { PanelTitle } from '../PanelTitle';
import { to } from '../pages/addresses';
import { ReminderStatus } from '../ReminderStatus';
import { useScience } from '../science/use-science';
import '../science/sky.css';
import { viewerZone } from '../settings';
import {
  IRAN,
  localTime,
  nowruzEvent,
  nowruzOf,
  PLACES,
  remaining,
  unitName,
  type NamedPlace,
  type Nowruz,
} from './model';
import './nowruz.css';
import { TEXTS } from './texts';
import { COUNTS, useNow, useNowruz } from './use-now';

const UNITS = ['days', 'hours', 'minutes', 'seconds'] as const;
const YEARS = 5;

/** When the year begins, here and elsewhere, and how long it is until then. */
export default function NowruzView() {
  const { l10n, settings } = useApp();
  const { text } = useScience(TEXTS);
  const { nowruz, begun } = useNowruz();
  const { year, time, day, sourceId } = nowruz;
  const date = useDate();
  const iran = localTime(time, IRAN);
  const own = localTime(time, viewerZone(settings));
  const source = bundledData.sources.find(({ id }) => id === sourceId);

  return (
    <article className="nowruz">
      <section className="sky nowruz-hero">
        <h1>{text('title', { year })}</h1>
        {begun ? (
          <p className="greeting">{text('begun', { year })}</p>
        ) : (
          COUNTS && <Countdown time={time} />
        )}
        <p>{text('lead')}</p>
      </section>
      <div className="settings">
        <div>
          <section className="panel">
            <PanelTitle icon={CalendarRange}>
              {l10n.date(engine.fromDayNumber(day, 'solar-hijri'))}
            </PanelTitle>
            <p>
              {text(sourceId ? 'moment' : 'momentAbout', {
                year,
                weekday: l10n.weekday(engine.weekday(iran.day)),
                date: date(iran.day),
                time: l10n.number(sourceId ? iran.clockWithSeconds : iran.clock),
              })}{' '}
              {text('first', { weekday: l10n.weekday(engine.weekday(day)), date: date(day) })}
            </p>
            {COUNTS && (
              <p>
                <strong>{text('yours')}:</strong> {l10n.weekday(engine.weekday(own.day))}
                {l10n.text('list.separator')}
                {date(own.day)}
                {l10n.text('list.separator')}
                {l10n.number(own.clock)}
              </p>
            )}
            <p className="hint">
              {source ? (
                <a href={source.url} target="_blank" rel="noreferrer">
                  {text('official')}
                </a>
              ) : (
                text('calculated')
              )}
            </p>
            <p>
              <a href={to('science/new-year', l10n.locale)}>{text('why')}</a>
            </p>
          </section>
          {!begun && <Reminder nowruz={nowruz} />}
          <NextYears first={year + 1} />
        </div>
        <World time={time} />
      </div>
    </article>
  );
}

/** A day as the visitor counts, and also as Gregorian if that is something else. */
function useDate(): (day: DayNumber) => string {
  const { l10nFor, settings } = useApp();
  const write = (day: DayNumber, calendar: typeof settings.primary) =>
    l10nFor(calendar).date(engine.fromDayNumber(day, calendar));
  return (day) =>
    settings.primary === 'gregorian'
      ? write(day, 'gregorian')
      : `${write(day, settings.primary)} (${write(day, 'gregorian')})`;
}

/** Has the seconds for itself, so that the rest of the page is not drawn again. */
function Countdown({ time }: { time: number }) {
  const left = remaining(useNow(), time);
  const { l10n } = useApp();
  return (
    <div role="timer" className="countdown">
      {UNITS.map((unit) => (
        <span key={unit}>
          <strong>
            {l10n.number(unit === 'days' ? left[unit] : String(left[unit]).padStart(2, '0'))}
          </strong>{' '}
          {unitName(left[unit], unit, l10n.locale)}
        </span>
      ))}
    </div>
  );
}

function World({ time }: { time: number }) {
  const { l10n, l10nFor, settings } = useApp();
  const { text } = useScience(TEXTS);
  const [chosen, setChosen] = useState<readonly NamedPlace[]>([]);
  return (
    <section className="panel">
      <PanelTitle icon={Globe2}>{text('worldTitle')}</PanelTitle>
      <p>{text('worldText')}</p>
      <table>
        <thead>
          <tr>
            <th scope="col">{text('place')}</th>
            <th scope="col">{text('dayColumn')}</th>
            <th scope="col">{text('timeColumn')}</th>
          </tr>
        </thead>
        <tbody>
          {[...chosen, ...PLACES].map(({ names, zone }, i) => {
            const { day, clock } = localTime(time, zone);
            return (
              <tr key={names.en + zone} data-chosen={i < chosen.length || undefined}>
                <th scope="row">
                  <bdi>{names[l10n.locale]}</bdi>
                </th>
                <td>
                  {l10n.weekday(engine.weekday(day))}
                  {l10n.text('list.separator')}
                  {l10nFor(settings.primary).dayAndMonth(
                    engine.fromDayNumber(day, settings.primary),
                  )}
                </td>
                <td>{l10n.number(clock)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <h3>{text('other')}</h3>
      <CitySearch
        onFound={({ names, zone }) =>
          setChosen([
            { names, zone },
            ...chosen.filter((item) => item.names.en !== names.en || item.zone !== zone),
          ])
        }
      />
    </section>
  );
}

function Reminder({ nowruz }: { nowruz: Nowruz }) {
  const { l10n, personal, change, today } = useApp();
  const { text } = useScience(TEXTS);
  const files = useFiles();
  const create = () =>
    nowruzEvent(nowruz, text('eventTitle', { year: nowruz.year }), new Date().toISOString());
  const added =
    personal.status === 'ready' &&
    personal.data.events.some(({ id }) => id === `nowruz-${nowruz.year}`);
  const share = files.share ?? files.save;
  return (
    <section className="panel">
      <PanelTitle icon={BellRing}>{text('remindTitle')}</PanelTitle>
      <p>{text('remindText')}</p>
      <div className="nowruz-actions">
        <button
          type="button"
          disabled={added || personal.status !== 'ready'}
          onClick={() => void change({ events: { put: [create()] } }, text('added'))}
        >
          {added ? (
            <Check size={18} aria-hidden="true" />
          ) : (
            <BellRing size={18} aria-hidden="true" />
          )}
          {text(added ? 'added' : 'add')}
        </button>
        <button
          type="button"
          onClick={() =>
            share({
              name: `nowruz-${nowruz.year}.ics`,
              text: calendarFile({ events: [create()], categories: [] }, today).text,
              type: 'text/calendar',
            })
          }
        >
          <Download size={18} aria-hidden="true" />
          {text('file')}
        </button>
      </div>
      {files.problem && <p role="alert">{files.problem}</p>}
      {added && (
        <>
          <ReminderStatus />
          <p>
            <a href={to('agenda', l10n.locale)}>{l10n.text('view.agenda')}</a>
          </p>
        </>
      )}
    </section>
  );
}

function NextYears({ first }: { first: number }) {
  const { l10n, l10nFor } = useApp();
  const { text } = useScience(TEXTS);
  return (
    <section className="panel">
      <PanelTitle icon={CalendarRange}>{text('yearsTitle')}</PanelTitle>
      <table>
        <thead>
          <tr>
            <th scope="col">{text('year')}</th>
            <th scope="col">
              {l10n.dayAndMonth({ calendar: 'solar-hijri', year: 1, month: 1, day: 1 })}
            </th>
            <th scope="col">{text('begins')}</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: YEARS }, (_, i) => nowruzOf(first + i)).map(
            ({ year, day, time, sourceId }) => {
              const iran = localTime(time, IRAN);
              const gregorian = (value: DayNumber) => engine.fromDayNumber(value, 'gregorian');
              return (
                <tr key={year}>
                  <th scope="row">{l10n.number(year)}</th>
                  <td>
                    {l10n.weekday(engine.weekday(day))}
                    {l10n.text('list.separator')}
                    {l10nFor('gregorian').date(gregorian(day))}
                  </td>
                  <td>
                    {l10nFor('gregorian').dayAndMonth(gregorian(iran.day))}
                    {l10n.text('list.separator')}
                    {sourceId
                      ? l10n.number(iran.clock)
                      : text('about', { time: l10n.number(iran.clock) })}
                  </td>
                </tr>
              );
            },
          )}
        </tbody>
      </table>
    </section>
  );
}
