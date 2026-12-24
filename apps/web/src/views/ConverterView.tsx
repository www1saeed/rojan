import {
  CALENDAR_KINDS,
  InvalidDateError,
  UnsupportedDateError,
  type CalendarKind,
  type DayNumber,
} from '@rojan/calendar-core';
import { parseInteger, type MessageKey } from '@rojan/localization';
import { useState } from 'react';
import { engine, isSelectable } from '../calendar';
import { useApp } from '../context';
import { DateList } from '../DateList';

export function ConverterView() {
  const { l10n, settings, selected, select } = useApp();
  const fieldsFor = (calendar: CalendarKind, dayNumber: DayNumber) => {
    const { year, month, day } = engine.fromDayNumber(dayNumber, calendar);
    return { calendar, month, year: l10n.number(year), day: l10n.number(day) };
  };
  const [fields, setFields] = useState(() => fieldsFor(settings.primary, selected));

  let result: DayNumber | undefined;
  let error: MessageKey | undefined;
  try {
    result = engine.toDayNumber({
      calendar: fields.calendar,
      year: parseInteger(fields.year) ?? Number.NaN,
      month: fields.month,
      day: parseInteger(fields.day) ?? Number.NaN,
    });
  } catch (cause) {
    if (cause instanceof InvalidDateError) error = 'converter.invalid';
    else if (cause instanceof UnsupportedDateError) error = 'converter.unsupported';
    else throw cause;
  }

  return (
    <section className="panel converter">
      <h1>{l10n.text('converter.title')}</h1>
      <div className="fields">
        <label>
          {l10n.text('converter.from')}
          <select
            value={fields.calendar}
            onChange={(e) => {
              const calendar = e.target.value as CalendarKind;
              // Keep showing the same day; an unusable input is replaced by the selected day.
              setFields(fieldsFor(calendar, result ?? selected));
            }}
          >
            {CALENDAR_KINDS.map((calendar) => (
              <option key={calendar} value={calendar}>
                {l10n.text(`calendar.${calendar}`)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {l10n.text('converter.day')}
          <input
            inputMode="numeric"
            autoComplete="off"
            size={4}
            value={fields.day}
            aria-invalid={error !== undefined}
            onChange={(e) => setFields({ ...fields, day: e.target.value })}
          />
        </label>
        <label>
          {l10n.text('nav.month')}
          <select
            value={fields.month}
            onChange={(e) => setFields({ ...fields, month: Number(e.target.value) })}
          >
            {l10n.monthNames(fields.calendar).map((name, i) => (
              <option key={name} value={i + 1}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {l10n.text('nav.year')}
          <input
            inputMode="numeric"
            autoComplete="off"
            size={6}
            value={fields.year}
            aria-invalid={error !== undefined}
            onChange={(e) => setFields({ ...fields, year: e.target.value })}
          />
        </label>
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
              <a className="button" href="#month" onClick={() => select(result)}>
                {l10n.text('converter.open')}
              </a>
            )}
          </>
        )}
      </div>
    </section>
  );
}
