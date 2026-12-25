import { CALENDAR_KINDS } from '@rojan/calendar-core';
import { CalendarCheck, ChevronLeft, ChevronRight } from 'lucide-react';
import type { View } from './pages/addresses';
import { engine, moveMonths, withMonth } from './calendar';
import { useApp } from './context';
import { IconButton } from './IconButton';

const range = (first: number, last: number): number[] =>
  Array.from({ length: last - first + 1 }, (_, i) => first + i);

/** Heading with the current period, and the controls to move through time. */
export function PeriodNavigation({ view }: { view: View }) {
  const { l10n, l10nFor, settings, selected, today, select } = useApp();
  const { primary } = settings;
  const date = engine.fromDayNumber(selected, primary);
  const years = engine.yearRange(primary);

  const move = (step: 1 | -1) => {
    if (view === 'day') select(selected + step);
    else if (view === 'week') select(selected + 7 * step);
    else select(moveMonths(selected, primary, view === 'occasions' ? 12 * step : step));
  };

  /** The months of another calendar that the shown month touches. */
  const span = (calendar: (typeof CALENDAR_KINDS)[number]): string => {
    const names = l10nFor(calendar);
    const first = selected - date.day + 1;
    const last = first + engine.monthLength(primary, date.year, date.month) - 1;
    const from = engine.fromDayNumber(first, calendar);
    const to = engine.fromDayNumber(last, calendar);
    if (from.year !== to.year) return `${names.monthAndYear(from)} – ${names.monthAndYear(to)}`;
    if (from.month === to.month) return names.monthAndYear(from);
    return `${names.monthName(calendar, from.month)} – ${names.monthAndYear(to)}`;
  };

  return (
    <div className="period">
      <div>
        <h1>
          {view === 'occasions'
            ? `${l10n.text('view.occasions')} ${l10n.number(date.year)}`
            : l10n.monthAndYear(date)}
        </h1>
        {view === 'month' && (
          <p className="period-spans">
            {CALENDAR_KINDS.filter((c) => c !== primary && settings.secondary.includes(c)).map(
              (calendar) => (
                <span key={calendar} data-calendar={calendar}>
                  {span(calendar)}
                </span>
              ),
            )}
          </p>
        )}
      </div>
      <div className="period-controls">
        <IconButton
          icon={ChevronLeft}
          className="mirrored"
          label={l10n.text('nav.previous')}
          onClick={() => move(-1)}
        />
        <button
          type="button"
          data-tip={[
            l10n.weekday(engine.weekday(today)),
            l10n.date(engine.fromDayNumber(today, primary)),
          ].join(l10n.text('list.separator'))}
          onClick={() => select(today)}
        >
          <CalendarCheck size={18} aria-hidden="true" />
          {l10n.text('nav.today')}
        </button>
        <IconButton
          icon={ChevronRight}
          className="mirrored"
          label={l10n.text('nav.next')}
          onClick={() => move(1)}
        />
        {view !== 'occasions' && (
          <select
            aria-label={l10n.text('nav.month')}
            value={date.month}
            onChange={(e) => select(withMonth(date, date.year, Number(e.target.value)))}
          >
            {l10n.monthNames(primary).map((name, i) => (
              <option key={name} value={i + 1}>
                {name}
              </option>
            ))}
          </select>
        )}
        <select
          aria-label={l10n.text('nav.year')}
          value={date.year}
          onChange={(e) => select(withMonth(date, Number(e.target.value), date.month))}
        >
          {range(years.first, years.last).map((year) => (
            <option key={year} value={year}>
              {l10n.number(year)}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
