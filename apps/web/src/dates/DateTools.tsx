import { parseInteger } from '@rojan/localization';
import { CalendarPlus, Ruler } from 'lucide-react';
import { useState } from 'react';
import { engine } from '../calendar';
import { Choice } from '../Choice';
import { useApp } from '../context';
import { DateList } from '../DateList';
import { PanelTitle } from '../PanelTitle';
import './dates.css';
import { DayField, useTypedDay } from './DayField';
import { periodBetween, shifted, UNITS, type Unit } from './model';
import { useDates } from './use-dates';

/** How far two dates are apart. */
export function Distance() {
  const { today, selected } = useApp();
  const { l10n, text, period } = useDates();
  const from = useTypedDay(today);
  const until = useTypedDay(selected === today ? undefined : selected);
  const known = from.day !== undefined && until.day !== undefined;
  const [first, last] = [from.day ?? 0, until.day ?? 0].sort((a, b) => a - b) as [number, number];
  const days = last - first;
  return (
    <section className="panel date-tool">
      <PanelTitle icon={Ruler}>{text('distance')}</PanelTitle>
      <DayField label={text('from')} typed={from} />
      <DayField label={text('until')} typed={until} />
      <div aria-live="polite">
        {known && (
          <>
            <p className="date-result">{period({ days })}</p>
            <ul>
              {days >= 7 && <li>{period({ weeks: Math.floor(days / 7), days: days % 7 })}</li>}
              {days > 27 && (
                <li>
                  {period(periodBetween(first, last, from.calendar))} (
                  {l10n.text(`calendar.${from.calendar}`)})
                </li>
              )}
              {days > 0 && <li>{text('both', { days: days + 1 })}</li>}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}

const DIRECTIONS = ['later', 'earlier'] as const;

/** The date some days, weeks, months or years before or after another one. */
export function Shift() {
  const { selected } = useApp();
  const { l10n, text } = useDates();
  const start = useTypedDay(selected);
  const [amount, setAmount] = useState(() => l10n.number(100));
  const [unit, setUnit] = useState<Unit>('days');
  const [direction, setDirection] = useState<(typeof DIRECTIONS)[number]>('later');
  const count = parseInteger(amount);
  const valid = count !== undefined && count >= 0;
  const result =
    start.day === undefined || !valid
      ? undefined
      : shifted(start.day, direction === 'later' ? count : -count, unit, start.calendar);
  return (
    <section className="panel date-tool">
      <PanelTitle icon={CalendarPlus}>{text('shift')}</PanelTitle>
      <DayField label={text('start')} typed={start} />
      <div className="fields">
        <label>
          {text('amount')}
          <input
            inputMode="numeric"
            autoComplete="off"
            size={6}
            maxLength={7}
            value={amount}
            aria-invalid={!valid && amount !== ''}
            onChange={(e) => setAmount(l10n.number(e.target.value))}
          />
        </label>
        <Choice
          label={text('unit')}
          value={unit}
          options={UNITS}
          name={(option) => text(option)}
          onChange={setUnit}
        />
        <Choice
          label={text('direction')}
          value={direction}
          options={DIRECTIONS}
          name={(option) => text(option)}
          onChange={setDirection}
        />
      </div>
      <div aria-live="polite">
        {result !== undefined ? (
          <>
            <p className="date-result">{l10n.weekday(engine.weekday(result))}</p>
            <DateList day={result} />
          </>
        ) : (
          start.day !== undefined && valid && <p className="error">{text('beyond')}</p>
        )}
      </div>
    </section>
  );
}
