import type { DayNumber } from '@rojan/calendar-core';
import { usePopup } from './context';
import { datesOf } from './days';

/** One day in all three calendars, the main one first. */
export function DateList({ day }: { day: DayNumber }) {
  const { l10n, l10nFor, settings } = usePopup();
  const dates = datesOf(day, settings.primary);
  return (
    <>
      <dl className="dates">
        {dates.map((date) => (
          <div key={date.calendar} data-calendar={date.calendar}>
            <dt>{l10n.text(`calendar.${date.calendar}`)}</dt>
            <dd>{l10nFor(date.calendar).date(date)}</dd>
          </div>
        ))}
      </dl>
      {dates.some(({ status }) => status === 'calculated') && (
        <p className="hint">{l10n.text('status.calculated.hint')}</p>
      )}
    </>
  );
}
