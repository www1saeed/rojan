import { titleOf } from '../people/titles';
import { CALENDAR_KINDS, type CalendarKind, type DayNumber } from '@rojan/calendar-core';
import type { ReactNode } from 'react';
import brand from '../../../../config/brand.json';
import { engine, eventCalendar, isRestDay } from '../calendar';
import { useApp, usePersonalEvents } from '../context';
import { daysOf, monthsOf } from '../period';
import { useScience } from '../science/use-science';
import { byDay } from '../year/Holidays';
import { YearMonths } from '../year/YearMonths';
import { TEXTS } from './texts';

export interface SheetChoice {
  readonly calendar: CalendarKind;
  readonly year: number;
  /** Calendars whose days are shown as well; the main one is left out. */
  readonly others: readonly CalendarKind[];
  /** All occasions of the settings, and not only the holidays. */
  readonly occasions: boolean;
  /** Events of the user. */
  readonly own: boolean;
}

/** Titles that fit into a day; the rest is counted. */
const LINES = 3;

const isOpen = ({ dateStatus }: { dateStatus?: string }) =>
  dateStatus !== undefined && dateStatus !== 'official';

/** The holidays belong to the calendar, whatever the user has hidden on the screen. */
const holidaysBetween = (first: DayNumber, last: DayNumber) =>
  eventCalendar.between(first, last).filter(({ event }) => event.isHoliday);

function Sheet(props: {
  title: string;
  calendar: CalendarKind;
  others: readonly CalendarKind[];
  first: DayNumber;
  last: DayNumber;
  open: boolean;
  children: ReactNode;
}) {
  const { l10nFor } = useApp();
  const { text } = useScience(TEXTS);
  const { title, calendar, others, first, last, open, children } = props;
  const official = eventCalendar.covers(first) && eventCalendar.covers(last);
  return (
    <div className="paper">
      <article className="sheet">
        <header>
          <h3>{title}</h3>
          <p>
            {others
              .filter((kind) => kind !== calendar)
              .map((kind) => (
                <span key={kind} data-calendar={kind}>
                  {monthsOf(l10nFor, kind, first, last)}
                </span>
              ))}
          </p>
        </header>
        {children}
        <footer>
          <span>
            {open && text('star')} {!official && text('calculated')}
          </span>
          <bdi>{new URL(brand.url).host}</bdi>
        </footer>
      </article>
    </div>
  );
}

export function YearSheet({ calendar, year, others }: SheetChoice) {
  const { l10n, l10nFor } = useApp();
  const { first, last } = daysOf(calendar, year);
  const holidays = holidaysBetween(first, last);
  const other = CALENDAR_KINDS.find((kind) => kind !== calendar && others.includes(kind));
  return (
    <Sheet
      title={l10n.number(year)}
      {...{ calendar, others, first, last }}
      open={holidays.some(isOpen)}
    >
      <YearMonths calendar={calendar} year={year} holidays={holidays} others={others} plain />
      <ul className="sheet-holidays">
        {byDay(holidays).map(([day, found]) => (
          <li key={day}>
            <b>{l10n.dayAndMonth(engine.fromDayNumber(day, calendar))}</b>{' '}
            {other && (
              <small data-calendar={other}>
                {l10nFor(other).dayAndMonth(engine.fromDayNumber(day, other))}
              </small>
            )}{' '}
            {found.map(({ event }) => event.title[l10n.locale]).join(l10n.text('list.separator'))}
            {found.some(isOpen) && '*'}
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

export function MonthSheet(props: SheetChoice & { month: number }) {
  const { l10n, l10nFor, settings, occasions: chosen } = useApp();
  const { text } = useScience(TEXTS);
  const { calendar, year, month, others, occasions, own } = props;
  const { first, last } = daysOf(calendar, year, month);
  const weeks = engine.monthWeeks(calendar, year, month, settings.weekStart);
  const holidays = holidaysBetween(first, last);
  const rest = occasions ? chosen(first, last).filter(({ event }) => !event.isHoliday) : [];
  const personal = usePersonalEvents(first, last);
  const events = own ? personal : [];
  return (
    <Sheet
      title={l10n.monthAndYear({ calendar, year, month })}
      {...{ calendar, others, first, last }}
      open={[...holidays, ...rest].some(isOpen)}
    >
      <table className="sheet-month">
        <thead>
          <tr>
            {weeks[0]!.map((day) => (
              <th key={day} scope="col">
                {l10n.weekday(engine.weekday(day))}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((day) => {
                if (day < first || day > last) return <td key={day} />;
                const free = holidays.filter((item) => item.day === day);
                const lines = [
                  ...free.map((item) => ({
                    key: item.event.id,
                    title: `${item.event.title[l10n.locale]}${isOpen(item) ? '*' : ''}`,
                    kind: 'holiday',
                  })),
                  ...events
                    .filter((item) => item.firstDay <= day && item.lastDay >= day)
                    .map((item) => ({
                      key: `${item.event.id}-${item.step}`,
                      title: [item.time && l10n.number(item.time.start), titleOf(l10n, item)]
                        .filter(Boolean)
                        .join(' '),
                      kind: 'own',
                    })),
                  ...rest
                    .filter((item) => item.day === day)
                    .map((item) => ({
                      key: item.event.id,
                      title: `${item.event.title[l10n.locale]}${isOpen(item) ? '*' : ''}`,
                      kind: 'occasion',
                    })),
                ];
                const shown = lines.length > LINES ? lines.slice(0, LINES - 1) : lines;
                return (
                  <td key={day} data-red={free.length > 0 || isRestDay(day, calendar) || undefined}>
                    <div>
                      <b>{l10n.number(day - first + 1)}</b>
                      <small>
                        {others
                          .filter((kind) => kind !== calendar)
                          .map((kind) => (
                            <span key={kind} data-calendar={kind}>
                              {l10nFor(kind).number(engine.fromDayNumber(day, kind).day)}
                            </span>
                          ))}
                      </small>
                      {shown.map(({ key, title, kind }) => (
                        <p key={key} data-kind={kind}>
                          <bdi>{title}</bdi>
                        </p>
                      ))}
                      {lines.length > shown.length && (
                        <p data-kind="occasion">
                          {text('more', { count: lines.length - shown.length })}
                        </p>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="sheet-notes">{text('notes')}</div>
    </Sheet>
  );
}
