import type { CalendarKind } from '@rojan/calendar-core';
import { useApp } from './context';
import type { DateFields } from './event-draft';

/** Day, month and year of a date, in any digits. */
export function DateInput(props: {
  calendar: CalendarKind;
  value: DateFields;
  invalid?: boolean;
  /** Without it, only the day and the month are asked for. */
  withYear?: boolean;
  onChange: (value: DateFields) => void;
}) {
  const { l10n } = useApp();
  const { calendar, value, invalid = false, withYear = true, onChange } = props;
  return (
    <>
      <label>
        {l10n.text('converter.day')}
        <input
          inputMode="numeric"
          autoComplete="off"
          size={4}
          value={value.day}
          aria-invalid={invalid}
          onChange={(e) => onChange({ ...value, day: l10n.number(e.target.value) })}
        />
      </label>
      <label>
        {l10n.text('nav.month')}
        <select
          value={value.month}
          onChange={(e) => onChange({ ...value, month: Number(e.target.value) })}
        >
          {l10n.monthNames(calendar).map((name, i) => (
            <option key={name} value={i + 1}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {withYear && (
        <label>
          {l10n.text('nav.year')}
          <input
            inputMode="numeric"
            autoComplete="off"
            size={6}
            value={value.year}
            aria-invalid={invalid}
            onChange={(e) => onChange({ ...value, year: l10n.number(e.target.value) })}
          />
        </label>
      )}
    </>
  );
}
