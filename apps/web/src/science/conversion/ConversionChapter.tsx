import {
  CALENDAR_KINDS,
  InvalidDateError,
  UnsupportedDateError,
  type CalendarKind,
  type DayNumber,
} from '@rojan/calendar-core';
import type { MessageKey } from '@rojan/localization';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { clampDay, engine, FIRST_DAY, isSelectable, LAST_DAY } from '../../calendar';
import { useApp } from '../../context';
import { DateInput } from '../../DateInput';
import { dateFields, readDate } from '../../event-draft';
import { IconButton } from '../../IconButton';
import { Chapter } from '../Chapter';
import { useScience } from '../use-science';
import { partsOf, wayBack, type Part } from './model';
import { Ribbons } from './Ribbons';
import { TEXTS } from './texts';

const WEEK = [0, 1, 2, 3, 4, 5, 6] as const;

/** Leads from a date to its day number and back into every calendar. */
export function ConversionChapter() {
  const { settings, selected, today, l10nFor } = useApp();
  const { l10n, text, gregorian } = useScience(TEXTS);
  const [calendar, setCalendar] = useState<CalendarKind>(settings.primary);
  const [day, setDay] = useState<DayNumber>(selected);
  const [fields, setFields] = useState(() => dateFields(selected, settings.primary, l10n.number));
  const [error, setError] = useState<MessageKey>();

  const show = (value: DayNumber, kind = calendar) => {
    const valid = clampDay(value);
    setDay(valid);
    setFields(dateFields(valid, kind, l10n.number));
    setError(undefined);
  };
  const type = (value: typeof fields) => {
    setFields(value);
    // While a date is incomplete, the page keeps showing the last one.
    try {
      const typed = readDate(value, calendar);
      if (isSelectable(typed)) setDay(typed);
      setError(isSelectable(typed) ? undefined : 'converter.unsupported');
    } catch (cause) {
      if (cause instanceof InvalidDateError) setError('converter.invalid');
      else if (cause instanceof UnsupportedDateError) setError('converter.unsupported');
      else throw cause;
    }
  };

  const date = engine.fromDayNumber(day, calendar);
  const month = l10n.monthName(calendar, date.month);
  const official = date.status === undefined || date.status === 'official';
  const year = wayBack(day, calendar);
  const yearLength =
    engine.toDayNumber({ calendar, year: date.year + 1, month: 1, day: 1 }) - year.start;
  const line = ({ key }: Part): string => {
    if (key === 'monthStart')
      return text(`${key}.${official ? 'official' : 'calculated'}`, { month });
    return text(key, { n: date.year - 1, year: date.year, month });
  };
  const apart = day - today;
  const near = ({ '-1': 'yesterday', 0: 'today', 1: 'tomorrow' } as const)[apart];
  const distance = near ? text(near) : text(apart < 0 ? 'past' : 'future', { n: Math.abs(apart) });
  const [Back, Forward] =
    l10n.locale === 'fa' ? [ChevronRight, ChevronLeft] : [ChevronLeft, ChevronRight];
  return (
    <Chapter
      id="conversion"
      lead={text('lead')}
      sources={text('sources', { first: gregorian(FIRST_DAY), last: gregorian(LAST_DAY) })}
    >
      <section>
        <h2>{text('ribbonTitle')}</h2>
        <p>{text('ribbonText')}</p>
        <div className="panel">
          <div className="fields">
            <label>
              {l10n.text('converter.from')}
              <select
                value={calendar}
                onChange={(e) => {
                  const next = e.target.value as CalendarKind;
                  setCalendar(next);
                  show(day, next);
                }}
              >
                {CALENDAR_KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {l10n.text(`calendar.${kind}`)}
                  </option>
                ))}
              </select>
            </label>
            <DateInput
              calendar={calendar}
              value={fields}
              invalid={error !== undefined}
              onChange={type}
            />
          </div>
          <div aria-live="polite">{error && <p className="error">{l10n.text(error)}</p>}</div>
          <Ribbons day={day} onDay={show} />
          <div className="day-choice">
            <IconButton icon={Back} label={text('earlier')} onClick={() => show(day - 1)} />
            <input
              type="range"
              min={1}
              max={yearLength}
              value={year.dayOfYear}
              aria-label={text('dayOfYear')}
              aria-valuetext={l10nFor(calendar).date(date)}
              onChange={(e) => show(year.start + Number(e.target.value) - 1)}
            />
            <IconButton icon={Forward} label={text('later')} onClick={() => show(day + 1)} />
          </div>
          <p role="status" className="verdict">
            {text('dayNumber')} {l10n.number(day)}. {distance}
          </p>
        </div>
        <p>{text('numberText')}</p>
      </section>

      <section>
        <h2>{text('toTitle')}</h2>
        <p>{text('toText', { date: l10nFor(calendar).date(date) })}</p>
        <div className="panel">
          <table className="sum">
            <tbody>
              {partsOf(date).map((part) => (
                <tr key={part.key}>
                  <th scope="row">{line(part)}</th>
                  <td>{l10n.number(part.value)}</td>
                </tr>
              ))}
              <tr>
                <th scope="row">{text('dayNumber')}</th>
                <td>{l10n.number(day)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        {calendar === 'lunar-hijri' && <p>{text('lunar')}</p>}
      </section>

      <section>
        <h2>{text('weekdayTitle')}</h2>
        <p>{text('weekdayText')}</p>
        <div className="panel">
          <p dir="ltr" className="formula">
            ({l10n.number(day)} + {l10n.number(1)}) mod {l10n.number(7)} ={' '}
            <strong>{l10n.number(engine.weekday(day))}</strong>
          </p>
          <ol className="weekdays">
            {WEEK.map((weekday) => (
              <li
                key={weekday}
                data-now={weekday === engine.weekday(day) || undefined}
                aria-current={weekday === engine.weekday(day) || undefined}
              >
                <b>{l10n.number(weekday)}</b>
                <span aria-hidden="true">{l10n.weekday(weekday, 'short')}</span>
                <span className="visually-hidden">{l10n.weekday(weekday)}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section>
        <h2>{text('backTitle')}</h2>
        <p>{text('backText')}</p>
        <div className="back">
          {CALENDAR_KINDS.map((kind) => {
            const back = wayBack(day, kind);
            return (
              <div key={kind} className="panel">
                <h3>{l10n.text(`calendar.${kind}`)}</h3>
                <table className="sum">
                  <tbody>
                    <tr>
                      <th scope="row">{text('yearStart', { year: back.date.year })}</th>
                      <td>{l10n.number(back.start)}</td>
                    </tr>
                    <tr>
                      <th scope="row">{text('dayOfYearIs', { n: day, start: back.start })}</th>
                      <td>{l10n.number(back.dayOfYear)}</td>
                    </tr>
                    <tr>
                      <th scope="row">{text('before')}</th>
                      <td>{l10n.number(back.before)}</td>
                    </tr>
                    <tr>
                      <th scope="row">{text('result')}</th>
                      <td>{l10n.number(back.date.day)}</td>
                    </tr>
                  </tbody>
                </table>
                <p className="verdict">{l10nFor(kind).date(back.date)}</p>
                {back.date.status && back.date.status !== 'official' && (
                  <p className="hint">{text('status')}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </Chapter>
  );
}
