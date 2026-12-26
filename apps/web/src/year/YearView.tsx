import type { DayNumber } from '@rojan/calendar-core';
import { CalendarHeart, Printer } from 'lucide-react';
import { engine } from '../calendar';
import { useApp, usePersonalEvents } from '../context';
import { OccasionNote } from '../DateList';
import { PanelTitle } from '../PanelTitle';
import { to } from '../pages/addresses';
import { daysOf } from '../period';
import { Holidays } from './Holidays';
import { YearMonths } from './YearMonths';

/** The year of the chosen day in the main calendar, with the holidays and events of the user. */
export function YearView() {
  const { l10n, settings, selected, occasions } = useApp();
  const { primary } = settings;
  const { year } = engine.fromDayNumber(selected, primary);
  const { first, last } = daysOf(primary, year);
  const holidays = occasions(first, last).filter(({ event }) => event.isHoliday);
  const marked = new Set<DayNumber>();
  for (const { firstDay, lastDay } of usePersonalEvents(first, last)) {
    for (let day = Math.max(firstDay, first); day <= Math.min(lastDay, last); day += 1) {
      marked.add(day);
    }
  }
  return (
    <>
      <YearMonths calendar={primary} year={year} holidays={holidays} marked={marked} />
      <p className="year-print">
        <a className="button-like" href={to('print', l10n.locale)}>
          <Printer size={18} aria-hidden="true" />
          {l10n.text('view.print')}
        </a>
      </p>
      <section className="panel year-holidays">
        <PanelTitle icon={CalendarHeart}>{l10n.text('year.holidays')}</PanelTitle>
        {holidays.length > 0 && (
          <Holidays
            calendar={primary}
            other={primary === 'gregorian' ? 'solar-hijri' : 'gregorian'}
            holidays={holidays}
          />
        )}
        <OccasionNote first={first} last={last} shown={holidays} />
      </section>
    </>
  );
}
