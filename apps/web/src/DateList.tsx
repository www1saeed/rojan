import { CALENDAR_KINDS, type DayNumber } from '@rojan/calendar-core';
import type { EventOccurrence } from '@rojan/calendar-data';
import { BriefcaseBusiness, Church, Flag, Flame, Globe, MoonStar } from 'lucide-react';
import { engine, eventCalendar } from './calendar';
import { useApp } from './context';
import { CardButton } from './cards/CardButton';
import { CARD_OF } from './cards/occasion-cards';
import { to } from './pages/addresses';

/** One day in all three calendars, the main one first. */
export function DateList({ day }: { day: DayNumber }) {
  const { l10n, l10nFor, settings } = useApp();
  const calendars = [...CALENDAR_KINDS].sort(
    (a, b) => Number(b === settings.primary) - Number(a === settings.primary),
  );
  const dates = calendars.map((calendar) => engine.fromDayNumber(day, calendar));
  return (
    <>
      <dl className="dates">
        {dates.map((date) => (
          <div key={date.calendar} data-calendar={date.calendar}>
            <dt>{l10n.text(`calendar.${date.calendar}`)}</dt>
            <dd>
              {l10nFor(date.calendar).date(date)}
              {date.status && (
                <span className="date-status">{l10n.text(`status.${date.status}`)}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {dates.some((date) => date.status === 'calculated') && (
        <p className="hint">
          {l10n.text('status.calculated.hint')}{' '}
          <a href={to('science/moon', l10n.locale)}>{l10n.text('science.link')}</a>
        </p>
      )}
    </>
  );
}

const isUncertain = ({ dateStatus }: EventOccurrence): boolean =>
  dateStatus !== undefined && dateStatus !== 'official';

/** With its kind and, if it follows another calendar than the main one, its date there. */
export function OccasionTitle({ occurrence }: { occurrence: EventOccurrence }) {
  const { l10n, l10nFor, settings } = useApp();
  const { event, day } = occurrence;
  const calendar = 'easter' in event.rule ? 'gregorian' : event.rule.calendar;
  const uncertain = isUncertain(occurrence);
  return (
    <>
      <span className={event.isHoliday ? 'holiday-title' : undefined}>
        {event.title[l10n.locale]}
      </span>{' '}
      <span className="chips">
        <span className="chip">{l10n.text(`occasion.${event.category}`)}</span>
        {occurrence.expected && <span className="chip">{l10n.text('occasions.expected')}</span>}
        {/* The date in the main calendar is on the screen already. */}
        {(calendar !== settings.primary || uncertain) && (
          <span className="chip" data-calendar={calendar}>
            {l10nFor(calendar).dayAndMonth(engine.fromDayNumber(day, calendar))}
            {uncertain && '*'}
          </span>
        )}
      </span>
    </>
  );
}

const KIND_ICONS = {
  national: Flag,
  religious: MoonStar,
  ancient: Flame,
  international: Globe,
  christian: Church,
  professional: BriefcaseBusiness,
};

/** The occasions of one day whose dates are on the screen already: only an icon and the title. */
export function OccasionList(props: {
  occurrences: readonly EventOccurrence[];
  /** Offers greeting cards. */
  cards?: boolean;
}) {
  const { occurrences, cards } = props;
  const { l10n } = useApp();
  return (
    <ul className="occasions">
      {occurrences.map((occurrence) => {
        const { id, category, isHoliday, title } = occurrence.event;
        const Icon = KIND_ICONS[category];
        const kind = l10n.text(`occasion.${category}`);
        return (
          <li key={id} data-holiday={isHoliday || undefined}>
            <span className="occasion-icon" data-tip={kind}>
              <Icon size={16} aria-hidden="true" />
              <span className="visually-hidden">{kind}: </span>
            </span>
            <span>
              {title[l10n.locale]}
              {isUncertain(occurrence) && '*'}
            </span>
            {cards && CARD_OF[id] && (
              <CardButton start={{ occasion: CARD_OF[id] }} title={title[l10n.locale]} />
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Says why a list of occasions may be empty, and how reliable it is. */
export function OccasionNote(props: {
  first: DayNumber;
  last: DayNumber;
  /** What the list shows, if that differs from the groups chosen in the settings. */
  shown?: readonly EventOccurrence[];
}) {
  const { l10n, occasions } = useApp();
  const { first, last, shown = occasions(first, last) } = props;
  const { firstYear, lastYear } = eventCalendar.supportedRange;
  const covered = eventCalendar.covers(first) && eventCalendar.covers(last);
  const unconfirmed = shown.some(({ event }) => !event.isOfficial);
  return (
    <>
      {!covered && (
        <p className="hint">
          {l10n.text('occasions.uncovered', { first: firstYear, last: lastYear })}
        </p>
      )}
      {shown.some(isUncertain) && <p className="hint">* {l10n.text('occasions.uncertain')}</p>}
      {shown.some(({ expected }) => expected) && (
        <p className="hint">{l10n.text('occasions.expected.hint')}</p>
      )}
      {unconfirmed && <p className="hint">{l10n.text('occasions.unconfirmed')}</p>}
    </>
  );
}
