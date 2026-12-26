import { CALENDAR_KINDS, type CalendarKind, type DayNumber } from '@rojan/calendar-core';
import type { EventOccurrence } from '@rojan/calendar-data';
import { engine, isRestDay } from '../calendar';
import { useApp } from '../context';
import { to } from '../pages/addresses';
import { daysOf, monthsOf } from '../period';
import './year.css';

/** The twelve months of a year, small enough to be seen together. Each leads to its month. */
export function YearMonths(props: {
  calendar: CalendarKind;
  year: number;
  holidays: readonly EventOccurrence[];
  /** Days with events of the user. */
  marked?: ReadonlySet<DayNumber>;
}) {
  const { l10n, l10nFor, settings, today, select } = useApp();
  const { calendar, year, holidays, marked } = props;
  const red = new Set(holidays.map(({ day }) => day));
  const others = CALENDAR_KINDS.filter(
    (kind) => kind !== calendar && settings.secondary.includes(kind),
  );
  return (
    <div className="year">
      {Array.from({ length: 12 }, (_, i) => {
        const month = i + 1;
        const { first, last } = daysOf(calendar, year, month);
        const weeks = engine.monthWeeks(calendar, year, month, settings.weekStart);
        const shows = today >= first && today <= last;
        return (
          <section key={month} data-current={shows || undefined}>
            <h2>
              <a href={to('month', l10n.locale)} onClick={() => select(shows ? today : first)}>
                {l10n.monthName(calendar, month)}
              </a>
            </h2>
            <p>
              {others.map((kind) => (
                <span key={kind} data-calendar={kind}>
                  {monthsOf(l10nFor, kind, first, last)}
                </span>
              ))}
            </p>
            <table>
              <thead>
                <tr>
                  {weeks[0]!.map((day) => {
                    const weekday = engine.weekday(day);
                    return (
                      <th key={day} scope="col" abbr={l10n.weekday(weekday)}>
                        {l10n.weekday(weekday, 'short')}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {weeks.map((week) => (
                  <tr key={week[0]}>
                    {week.map((day) => {
                      if (day < first || day > last) return <td key={day} />;
                      const holiday = red.has(day);
                      return (
                        <td
                          key={day}
                          aria-current={day === today ? 'date' : undefined}
                          data-red={holiday || isRestDay(day, calendar) || undefined}
                          data-holiday={holiday || undefined}
                          data-marked={marked?.has(day) || undefined}
                        >
                          {l10n.number(day - first + 1)}
                          {holiday && (
                            <span className="visually-hidden"> {l10n.text('day.holiday')}</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        );
      })}
    </div>
  );
}
