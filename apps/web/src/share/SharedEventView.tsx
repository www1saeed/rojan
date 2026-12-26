import { platform } from '@platform';
import { occurrencesBetween, isoToDay, type PersonalEvent } from '@rojan/event-engine';
import type { Locale } from '@rojan/localization';
import { CalendarCheck, CalendarPlus, Copy, Link } from 'lucide-react';
import { useMemo, useState } from 'react';
import { go, useSharedData } from '../browser-state';
import { clampDay, engine } from '../calendar';
import { useApp } from '../context';
import { DateList } from '../DateList';
import { to } from '../pages/addresses';
import { PanelTitle } from '../PanelTitle';
import { titleOf } from '../people/titles';
import { PlaceLink } from '../PlaceLink';
import { useScience } from '../science/use-science';
import { viewerZone } from '../settings';
import { repetition } from '../table-file';
import { dataIn, linkTo, readShared, sameEvent } from './link';
import { TEXTS } from './texts';
import './share.css';

/** On the website a page of its own, in the app behind the "#", like all views. */
const sharedAddress = (data: string, locale: Locale) => {
  const page = to('event', locale);
  return page.startsWith('#') ? `${page}/${data}` : `${page}#${data}`;
};

/** Shows the event of a link. Nothing is stored before the user agrees. */
export default function SharedEventView() {
  const { text } = useScience(TEXTS);
  const data = useSharedData();
  const event = useMemo(
    () => (data ? readShared(data, crypto.randomUUID(), new Date().toISOString()) : undefined),
    [data],
  );
  return (
    <article className="shared-event">
      <h1>{text(event ? 'heading' : 'inApp')}</h1>
      {event ? (
        <Preview key={data} event={event} />
      ) : (
        <section className="panel">
          {data && <p role="alert">{text('broken')}</p>}
          <Paste />
        </section>
      )}
    </article>
  );
}

function Paste() {
  const { l10n, text } = useScience(TEXTS);
  const [broken, setBroken] = useState(false);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = dataIn(String(new FormData(e.currentTarget).get('link')));
        setBroken(!data);
        if (data) go(sharedAddress(data, l10n.locale));
      }}
    >
      <label className="share-paste">
        {text('paste')}
        <input name="link" dir="ltr" autoComplete="off" required aria-invalid={broken} />
      </label>
      <p role="alert" className="error">
        {broken && text('broken')}
      </p>
      <button type="submit" className="primary">
        <Link size={18} aria-hidden="true" />
        {text('open')}
      </button>
    </form>
  );
}

function Preview({ event }: { event: PersonalEvent }) {
  const { settings, personal, select, change } = useApp();
  const { l10n, text } = useScience(TEXTS);
  const [copied, setCopied] = useState(false);
  const zone = viewerZone(settings);
  const start = isoToDay(engine, event.startDate);
  // In another time zone, it can be a day earlier or later here. The first ones may be removed.
  const [first] = occurrencesBetween(engine, [event], start - 1, start + 1, zone);
  const day = clampDay(first?.firstDay ?? start);
  const last = first?.lastDay ?? isoToDay(engine, event.endDate);
  const title = first ? titleOf(l10n, first) : event.title;
  const known = personal.data.events.some((own) => sameEvent(own, event));
  const { time, recurrence, location, description } = event;
  const { install } = platform;
  const show = () => {
    select(day);
    go(to('day', l10n.locale));
  };
  const clocks = first?.time && {
    start: l10n.number(first.time.start),
    end: l10n.number(first.time.end),
  };
  return (
    <>
      <section className="panel">
        <PanelTitle icon={CalendarPlus}>
          <bdi>{title}</bdi>
        </PanelTitle>
        <p className="shared-when">
          {l10n.weekday(engine.weekday(day))}
          {clocks && (
            <>
              {l10n.text('list.separator')}
              <bdi>{l10n.text('event.time', clocks)}</bdi>
            </>
          )}
        </p>
        <DateList day={day} />
        {last > day && (
          <p>
            {l10n.text('event.end')}:{' '}
            {l10n.date(engine.fromDayNumber(clampDay(last), settings.primary))}
          </p>
        )}
        {time && time.zone !== zone && (
          <p className="hint">
            {text('zone', {
              start: l10n.number(time.start),
              end: l10n.number(time.end),
              zone: `\u2068${time.zone}\u2069`,
            })}
          </p>
        )}
        {recurrence && <p>{text('repeats', { how: repetition(recurrence, l10n) })}</p>}
        {location && (
          <p className="shared-place">
            <bdi>{location}</bdi>
            <PlaceLink location={location} />
          </p>
        )}
        {description && (
          <p className="shared-notes" dir="auto">
            {description}
          </p>
        )}
        <p className="hint">{text('stranger')}</p>
        {known ? (
          <>
            <p role="status">{text('known')}</p>
            <button type="button" className="primary" onClick={show}>
              <CalendarCheck size={18} aria-hidden="true" />
              {text('show')}
            </button>
          </>
        ) : (
          <button
            type="button"
            className="primary"
            disabled={personal.status !== 'ready'}
            onClick={() =>
              void change({ events: { put: [event] } }, text('added', { title })).then(
                (stored) => stored && show(),
              )
            }
          >
            <CalendarPlus size={18} aria-hidden="true" />
            {text('add')}
          </button>
        )}
      </section>
      {install?.device() === 'ios' && !install.installed() && !known && (
        <section className="panel">
          <p>{text('otherApp')}</p>
          <button
            type="button"
            onClick={() =>
              void platform.copyText(linkTo(event, l10n.locale).url).then(
                () => setCopied(true),
                () => undefined,
              )
            }
          >
            <Copy size={18} aria-hidden="true" />
            {text('copy')}
          </button>
          <p role="status" className="hint">
            {copied && text('copied')}
          </p>
        </section>
      )}
    </>
  );
}
