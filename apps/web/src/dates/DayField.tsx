import {
  CALENDAR_KINDS,
  InvalidDateError,
  UnsupportedDateError,
  type CalendarKind,
  type DayNumber,
} from '@rojan/calendar-core';
import type { Localizer, MessageKey } from '@rojan/localization';
import { useState } from 'react';
import { useApp } from '../context';
import { DateInput } from '../DateInput';
import { dateFields, readDate, type DateFields } from '../event-draft';

export interface TypedDay {
  readonly calendar: CalendarKind;
  readonly fields: DateFields;
  /** Undefined as long as it is no date. */
  readonly day: DayNumber | undefined;
  /** Missing while something is still to be typed. */
  readonly error: MessageKey | undefined;
  readonly set: (calendar: CalendarKind, fields: DateFields) => void;
}

const EMPTY: DateFields = { year: '', month: 1, day: '' };

/** A date that is typed in one of the calendars. */
export function useTypedDay(initial: DayNumber | undefined): TypedDay {
  const { l10n, settings } = useApp();
  const [{ calendar, fields }, setTyped] = useState(() => ({
    calendar: settings.primary,
    fields: initial === undefined ? EMPTY : dateFields(initial, settings.primary, l10n.number),
  }));
  const set = (calendar: CalendarKind, fields: DateFields) => setTyped({ calendar, fields });
  let day: DayNumber | undefined;
  let error: MessageKey | undefined;
  if (fields.day.trim() && fields.year.trim()) {
    try {
      day = readDate(fields, calendar);
    } catch (cause) {
      if (cause instanceof InvalidDateError) error = 'converter.invalid';
      else if (cause instanceof UnsupportedDateError) error = 'converter.unsupported';
      else throw cause;
    }
  }
  return { calendar, fields, day, error, set };
}

/** The same day in another calendar; what is no date stays as it was typed. */
const inCalendar = ({ day, fields }: TypedDay, calendar: CalendarKind, l10n: Localizer) =>
  day === undefined ? fields : dateFields(day, calendar, l10n.number);

export function DayField({ label, typed }: { label: string; typed: TypedDay }) {
  const { l10n } = useApp();
  const { calendar, fields, error, set } = typed;
  return (
    <fieldset className="day-field">
      <legend>{label}</legend>
      <div className="fields">
        <DateInput
          calendar={calendar}
          value={fields}
          invalid={error !== undefined}
          onChange={(next) => set(calendar, next)}
        />
        <label>
          {l10n.text('converter.from')}
          <select
            value={calendar}
            onChange={(e) => {
              const next = CALENDAR_KINDS.find((kind) => kind === e.target.value)!;
              set(next, inCalendar(typed, next, l10n));
            }}
          >
            {CALENDAR_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {l10n.text(`calendar.${kind}`)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {error && (
        <p role="alert" className="error">
          {l10n.text(error)}
        </p>
      )}
    </fieldset>
  );
}
