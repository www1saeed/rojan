import type { DayNumber } from '@rojan/calendar-core';
import { dayToIso } from '@rojan/event-engine';
import {
  BellPlus,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Minus,
  NotebookPen,
  Pencil,
  RotateCcw,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { engine } from '../calendar';
import { useApp } from '../context';
import { IconButton } from '../IconButton';
import { PanelTitle } from '../PanelTitle';
import { useScience } from '../science/use-science';
import { isOwed, MOST_OWED } from '../settings';
import { DIARY_TEXTS } from './diary-texts';
import { FAST_STATES, nextState, openDays, stateAt, withState, type FastState } from './diary';
import { ramadanAt, ramadanOf } from './model';

const ICONS = { fasted: Check, missed: Minus, madeUp: RotateCcw };
/** For somebody who still has to make up days from long ago. */
const YEARS = 20;

/** Which days somebody has fasted, and how many are to be made up. */
export function FastingDiary() {
  const { l10nFor, settings, personal, today, change, changeSettings, openTask } = useApp();
  const { fastsOwed: owed } = settings;
  const { l10n, text } = useScience(DIARY_TEXTS);
  // Until the next Ramadan has begun, the last one matters.
  const next = ramadanAt(today);
  const latest = next.first <= today ? next.year : next.year - 1;
  const [chosen, setYear] = useState<number>();
  const [correcting, setCorrecting] = useState(false);
  const year = chosen ?? latest;
  // The pages of the website are written without anybody's data.
  if (personal.status !== 'ready') return null;

  const { data } = personal;
  const { first, length } = ramadanOf(year);
  const days = Array.from({ length }, (_, index) => first + index);
  const past = days.filter((day) => day <= today);
  const states = new Map(days.map((day) => [day, stateAt(data, day)]));
  const empty = past.filter((day) => states.get(day) === 'none');
  const open = openDays(data);
  const total = open.length + owed;
  const { primary } = settings;
  const dated = (day: DayNumber) =>
    `${l10n.weekday(engine.weekday(day))}${l10n.locale === 'fa' ? '' : ','} ${l10nFor(primary).date(engine.fromDayNumber(day, primary))}`;
  const store = (marked: readonly DayNumber[], state: FastState, message: string) =>
    void change(withState(data, marked, state, { now: new Date().toISOString(), today }), message);
  /** The number that the user has typed. What is fewer than in the diary was made up. */
  const correct = async (count: number) => {
    setCorrecting(false);
    const fewer = open.length - count;
    if (fewer > 0) {
      const marked = withState(data, open.slice(0, fewer), 'madeUp', {
        now: new Date().toISOString(),
        today,
      });
      if (!(await change(marked, text('corrected', { count })))) return;
    }
    changeSettings({ fastsOwed: Math.max(0, -fewer) });
  };
  const mark = (day: DayNumber, state: FastState) =>
    store([day], state, text('changed', { date: dated(day), state: text(state) }));

  return (
    <section className="panel ramadan-diary">
      <PanelTitle icon={NotebookPen}>{text('title')}</PanelTitle>
      <div className="ramadan-years">
        <IconButton
          icon={l10n.locale === 'fa' ? ChevronRight : ChevronLeft}
          label={text('earlier')}
          disabled={year <= latest - YEARS}
          onClick={() => setYear(year - 1)}
        />
        <h3 aria-live="polite">{text('year', { year })}</h3>
        <IconButton
          icon={l10n.locale === 'fa' ? ChevronLeft : ChevronRight}
          label={text('later')}
          disabled={year >= latest}
          onClick={() => setYear(year + 1)}
        />
      </div>
      <p className="hint">{text('hint')}</p>
      <ol className="ramadan-days">
        {days.map((day, index) => {
          const state = states.get(day)!;
          const Icon = state === 'none' ? undefined : ICONS[state];
          return (
            <li key={day}>
              <button
                type="button"
                data-state={state}
                disabled={day > today}
                aria-current={day === today ? 'date' : undefined}
                aria-label={text('day', {
                  number: index + 1,
                  date: dated(day),
                  state: text(state),
                })}
                onClick={() => mark(day, nextState(state))}
              >
                {l10n.number(index + 1)}
                <span aria-hidden="true">{Icon && <Icon size={16} />}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <ul className="ramadan-counts">
        {FAST_STATES.filter((state) => state !== 'none').map((state) => (
          <li key={state} data-state={state}>
            {text('count', {
              state: text(state),
              count: past.filter((day) => states.get(day) === state).length,
            })}
          </li>
        ))}
      </ul>
      {empty.length > 0 && (
        <button
          type="button"
          onClick={() => store(empty, 'fasted', text('filled', { count: empty.length }))}
        >
          <CheckCheck size={18} aria-hidden="true" />
          {text('fill')}
        </button>
      )}
      <h3>{total > 0 ? text('open', { count: total }) : text('nothing')}</h3>
      {owed > 0 && open.length > 0 && <p className="hint">{text('undated', { count: owed })}</p>}
      {correcting ? (
        <form
          className="ramadan-correct"
          onSubmit={(e) => {
            e.preventDefault();
            const count = Number(new FormData(e.currentTarget).get('count'));
            if (isOwed(count)) void correct(count);
          }}
        >
          <label>
            {text('number')}
            <input
              name="count"
              type="number"
              inputMode="numeric"
              min={0}
              max={MOST_OWED}
              required
              autoFocus
              defaultValue={total}
            />
          </label>
          <button type="submit" className="primary">
            <Check size={18} aria-hidden="true" />
            {text('save')}
          </button>
          <button type="button" onClick={() => setCorrecting(false)}>
            <X size={18} aria-hidden="true" />
            {l10n.text('event.cancel')}
          </button>
          <p className="hint">{text('numberHint')}</p>
        </form>
      ) : (
        <p>
          <button type="button" onClick={() => setCorrecting(true)}>
            <Pencil size={18} aria-hidden="true" />
            {text('correct')}
          </button>
        </p>
      )}
      {total > 0 && !correcting && (
        <>
          <div className="actions">
            <button
              type="button"
              className="primary"
              onClick={() =>
                open[0] === undefined
                  ? changeSettings({ fastsOwed: owed - 1 })
                  : mark(open[0], 'madeUp')
              }
            >
              <Check size={18} aria-hidden="true" />
              {text('one')}
            </button>
            <button
              type="button"
              onClick={() =>
                openTask({
                  title: text('task'),
                  due: dayToIso(engine, today + 7),
                  // At nine on the day before, so that there is time to prepare.
                  reminder: 900,
                })
              }
            >
              <BellPlus size={18} aria-hidden="true" />
              {text('remind')}
            </button>
          </div>
          <p className="hint">{text('oneHint')}</p>
        </>
      )}
      <p className="hint">{text('privacy')}</p>
    </section>
  );
}
