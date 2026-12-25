import type { CalendarKind, DayNumber } from '@rojan/calendar-core';
import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { usePopup } from './context';
import { datesOf } from './days';

/** One day in all three calendars, the main one first. */
export function DateList({ day }: { day: DayNumber }) {
  const { l10n, l10nFor, settings } = usePopup();
  const [copied, setCopied] = useState<{ day: DayNumber; calendar: CalendarKind } | null>(null);
  const dates = datesOf(day, settings.primary);
  return (
    <>
      <dl className="dates">
        {dates.map((date) => {
          const { calendar } = date;
          const text = l10nFor(calendar).date(date);
          const done = copied?.day === day && copied.calendar === calendar;
          const label = l10n.text(done ? 'extension.copied' : 'extension.copy', { date: text });
          return (
            <div key={calendar} data-calendar={calendar}>
              <dt>{l10n.text(`calendar.${calendar}`)}</dt>
              <dd>
                {text}
                <button
                  type="button"
                  className="copy"
                  aria-label={label}
                  title={label}
                  onClick={() =>
                    void navigator.clipboard.writeText(text).then(
                      () => setCopied({ day, calendar }),
                      () => setCopied(null),
                    )
                  }
                >
                  {done ? (
                    <Check size={15} aria-hidden="true" />
                  ) : (
                    <Copy size={15} aria-hidden="true" />
                  )}
                </button>
              </dd>
            </div>
          );
        })}
      </dl>
      {dates.some(({ status }) => status === 'calculated') && (
        <p className="hint">{l10n.text('status.calculated.hint')}</p>
      )}
    </>
  );
}
