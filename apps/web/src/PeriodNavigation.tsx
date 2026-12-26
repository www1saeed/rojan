import { CALENDAR_KINDS } from '@rojan/calendar-core';
import { CalendarCheck, ChevronLeft, ChevronRight } from 'lucide-react';
import type { View } from './pages/addresses';
import { engine, moveMonths, withMonth } from './calendar';
import { useApp } from './context';
import { IconButton } from './IconButton';
import { daysOf, monthsOf } from './period';

const range = (first: number, last: number): number[] =>
  Array.from({ length: last - first + 1 }, (_, i) => first + i);

/** Heading with the current period, and the controls to move through time. */
export function PeriodNavigation({ view }: { view: View }) {
  const { l10n, l10nFor, settings, selected, today, select } = useApp();
  const { primary } = settings;
  const date = engine.fromDayNumber(selected, primary);
  const years = engine.yearRange(primary);

  const yearly = view === 'year' || view === 'occasions';
  const move = (step: 1 | -1) => {
    if (view === 'day') select(selected + step);
    else if (view === 'week') select(selected + 7 * step);
    else select(moveMonths(selected, primary, yearly ? 12 * step : step));
  };

  const { first, last } = daysOf(primary, date.year, view === 'year' ? undefined : date.month);

  return (
    <div className="period">
      <div>
        <h1>
          {yearly
            ? `${l10n.text(`view.${view}`)} ${l10n.number(date.year)}`
            : l10n.monthAndYear(date)}
        </h1>
        {(view === 'month' || view === 'year') && (
          <p className="period-spans">
            {CALENDAR_KINDS.filter((c) => c !== primary && settings.secondary.includes(c)).map(
              (calendar) => (
                <span key={calendar} data-calendar={calendar}>
                  {monthsOf(l10nFor, calendar, first, last)}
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
        {!yearly && (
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
