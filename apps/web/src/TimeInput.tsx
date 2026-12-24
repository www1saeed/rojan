import { useState } from 'react';
import { useApp } from './context';
import { readClock } from './event-draft';

/**
 * A time of day in the chosen digits. The browser's own field always follows the language of the
 * browser. The value is HH:MM, or empty while the text is no time.
 */
export function TimeInput(props: {
  value: string;
  label?: string;
  onChange: (value: string) => void;
}) {
  const { l10n } = useApp();
  const { value, label, onChange } = props;
  const [typed, setTyped] = useState<string | null>(null);
  // The value can change from outside; then the typed text no longer belongs to it.
  const text = typed !== null && readClock(typed) === value ? typed : null;
  return (
    <input
      className="time"
      dir="ltr"
      inputMode="numeric"
      autoComplete="off"
      size={5}
      maxLength={5}
      placeholder={l10n.number('00:00')}
      {...(label ? { 'aria-label': label } : {})}
      aria-invalid={text !== null && value === ''}
      value={text ?? l10n.number(value)}
      onChange={(e) => {
        setTyped(l10n.number(e.target.value));
        onChange(readClock(e.target.value));
      }}
      // A readable time is shown in its usual form; anything else stays to be corrected.
      onBlur={() => value !== '' && setTyped(null)}
    />
  );
}
