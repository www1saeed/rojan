import { CALENDAR_KINDS, type DayNumber } from '@rojan/calendar-core';
import type { EventOccurrence } from '@rojan/calendar-data';
import { engine, eventCalendar } from './calendar';
import { useApp } from './context';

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
              {date.status && <span className="chip">{l10n.text(`status.${date.status}`)}</span>}
            </dd>
          </div>
        ))}
      </dl>
      {dates.some((date) => date.status === 'calculated') && (
        <p className="hint">{l10n.text('status.calculated.hint')}</p>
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
