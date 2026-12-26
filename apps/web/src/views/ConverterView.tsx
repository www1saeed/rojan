import {
  CALENDAR_KINDS,
  InvalidDateError,
  UnsupportedDateError,
  type CalendarKind,
  type DayNumber,
} from '@rojan/calendar-core';
import type { MessageKey } from '@rojan/localization';
import { CalendarDays, Hourglass } from 'lucide-react';
import { useState } from 'react';
import { engine, isSelectable } from '../calendar';
import { useApp } from '../context';
import { Distance, Shift } from '../dates/DateTools';
import '../explore.css';
import { DateInput } from '../DateInput';
import { DateList } from '../DateList';
import { dateFields, readDate } from '../event-draft';
import { to } from '../pages/addresses';

export function ConverterView() {
  const { l10n, settings, selected, select } = useApp();
  const [calendar, setCalendar] = useState(settings.primary);
  const [fields, setFields] = useState(() => dateFields(selected, settings.primary, l10n.number));

  let result: DayNumber | undefined;
  let error: MessageKey | undefined;
  try {
    result = readDate(fields, calendar);
  } catch (cause) {
    if (cause instanceof InvalidDateError) error = 'converter.invalid';
    else if (cause instanceof UnsupportedDateError) error = 'converter.unsupported';
    else throw cause;
  }

  return (
    <>
      <section className="panel converter">
        <h1>{l10n.text('converter.title')}</h1>
        <div className="fields">
          <label>
            {l10n.text('converter.from')}
            <select
              value={calendar}
              onChange={(e) => {
                const next = e.target.value as CalendarKind;
                setCalendar(next);
                // Keep showing the same day; an unusable input is replaced by the selected day.
                setFields(dateFields(result ?? selected, next, l10n.number));
              }}
            >
              {CALENDAR_KINDS.map((calendar) => (
                <option key={calendar} value={calendar}>
                  {l10n.text(`calendar.${calendar}`)}
                </option>
              ))}
            </select>
          </label>
          <DateInput
            calendar={calendar}
            value={fields}
            invalid={error !== undefined}
            onChange={setFields}
          />
        </div>
        <div aria-live="polite">
          {error && <p className="error">{l10n.text(error)}</p>}
          {result !== undefined && (
            <>
              <h2>
                {l10n.text('converter.result')}: {l10n.weekday(engine.weekday(result))}
              </h2>
              <DateList day={result} />
              {isSelectable(result) && (
                <a
                  className="button"
                  href={to('month', l10n.locale)}
                  onClick={() => select(result)}
                >
                  <CalendarDays size={18} aria-hidden="true" />
                  {l10n.text('converter.open')}
                </a>
              )}
              <p className="hint">
                <a href={to('science/conversion', l10n.locale)}>{l10n.text('science.link')}</a>
                {' · '}
                <a href={to('history', l10n.locale)}>{l10n.text('view.history')}</a>
              </p>
            </>
          )}
        </div>
      </section>
      <div className="converter-tools">
        <a className="explore-about" href={to('age', l10n.locale)}>
          <Hourglass size={24} aria-hidden="true" />
          <span>
            <strong>{l10n.text('view.age')}</strong>
            {l10n.text('explore.age')}
          </span>
        </a>
        <Distance />
        <Shift />
      </div>
    </>
  );
}
