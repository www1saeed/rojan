import {
  CALENDAR_KINDS,
  InvalidDateError,
  UnsupportedDateError,
  type CalendarKind,
  type DayNumber,
} from '@rojan/calendar-core';
import { parseInteger, type MessageKey } from '@rojan/localization';
import { useState } from 'react';
import { usePopup } from './context';
import { DateList } from './DateList';
import { engine } from './days';

/** A date while it is being typed. */
interface Fields {
  readonly year: string;
  readonly month: number;
  readonly day: string;
}

export function Converter() {
  const { l10n, settings, today } = usePopup();
  const fieldsOf = (day: DayNumber, calendar: CalendarKind): Fields => {
    const date = engine.fromDayNumber(day, calendar);
    return { year: l10n.number(date.year), month: date.month, day: l10n.number(date.day) };
  };
  const [calendar, setCalendar] = useState(settings.primary);
  const [fields, setFields] = useState(() => fieldsOf(today, settings.primary));

  let result: DayNumber | undefined;
  let error: MessageKey | undefined;
  try {
    result = engine.toDayNumber({
      calendar,
      year: parseInteger(fields.year) ?? Number.NaN,
      month: fields.month,
      day: parseInteger(fields.day) ?? Number.NaN,
    });
  } catch (cause) {
    if (cause instanceof InvalidDateError) error = 'converter.invalid';
    else if (cause instanceof UnsupportedDateError) error = 'converter.unsupported';
    else throw cause;
  }
  const number = (key: 'day' | 'year', label: MessageKey) => (
    <label>
      {l10n.text(label)}
      <input
        inputMode="numeric"
        autoComplete="off"
        value={fields[key]}
        aria-invalid={error !== undefined}
        onChange={(e) => setFields({ ...fields, [key]: l10n.number(e.target.value) })}
      />
    </label>
  );

  return (
    <>
      <h1>{l10n.text('converter.title')}</h1>
      <div className="fields">
        <label className="wide">
          {l10n.text('converter.from')}
          <select
            value={calendar}
            onChange={(e) => {
              const next = e.target.value as CalendarKind;
              setCalendar(next);
              // Keep showing the same day; an unusable input is replaced by today.
              setFields(fieldsOf(result ?? today, next));
            }}
          >
            {CALENDAR_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {l10n.text(`calendar.${kind}`)}
              </option>
            ))}
          </select>
        </label>
        {number('day', 'converter.day')}
        <label>
          {l10n.text('nav.month')}
          <select
            value={fields.month}
            onChange={(e) => setFields({ ...fields, month: Number(e.target.value) })}
          >
            {l10n.monthNames(calendar).map((name, i) => (
              <option key={name} value={i + 1}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {number('year', 'nav.year')}
      </div>
      <div aria-live="polite">
        {error && <p className="error">{l10n.text(error)}</p>}
        {result !== undefined && (
          <>
            <h2>{l10n.weekday(engine.weekday(result))}</h2>
            <DateList day={result} />
          </>
        )}
      </div>
    </>
  );
}
