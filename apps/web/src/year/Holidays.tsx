import type { CalendarKind, DayNumber } from '@rojan/calendar-core';
import type { EventOccurrence } from '@rojan/calendar-data';
import { engine } from '../calendar';
import { useApp } from '../context';
import { to } from '../pages/addresses';

/** Holidays in one row for each day, because two can fall on the same one. */
export function byDay(holidays: readonly EventOccurrence[]): [DayNumber, EventOccurrence[]][] {
  const days = new Map<DayNumber, EventOccurrence[]>();
  for (const holiday of holidays) {
    days.set(holiday.day, [...(days.get(holiday.day) ?? []), holiday]);
  }
  return [...days].sort(([a], [b]) => a - b);
}

/** The public holidays of a year with their dates in the main calendar and in another one. */
export function Holidays(props: {
  calendar: CalendarKind;
  other: CalendarKind;
  holidays: readonly EventOccurrence[];
}) {
  const { l10n, l10nFor, select } = useApp();
  const { calendar, other, holidays } = props;
  return (
    <table className="holidays">
      <thead>
        <tr>
          <th scope="col">{l10n.text('year.date')}</th>
          <th scope="col">{l10n.text('year.weekday')}</th>
          <th scope="col">{l10n.text(`calendar.${other}`)}</th>
          <th scope="col">{l10n.text('day.holiday')}</th>
        </tr>
      </thead>
      <tbody>
        {byDay(holidays).map(([day, found]) => (
          <tr key={day}>
            <th scope="row">
              <a href={to('day', l10n.locale)} onClick={() => select(day)}>
                {l10n.dayAndMonth(engine.fromDayNumber(day, calendar))}
              </a>
            </th>
            <td>{l10n.weekday(engine.weekday(day))}</td>
            <td data-calendar={other}>{l10nFor(other).date(engine.fromDayNumber(day, other))}</td>
            <td>
              {found.map(({ event }) => event.title[l10n.locale]).join(l10n.text('list.separator'))}
              {found.some(({ dateStatus }) => dateStatus && dateStatus !== 'official') && '*'}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
