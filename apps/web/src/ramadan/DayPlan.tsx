import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { engine } from '../calendar';
import { Choice } from '../Choice';
import { useApp } from '../context';
import { IconButton } from '../IconButton';
import { PanelTitle } from '../PanelTitle';
import { useScience } from '../science/use-science';
import { ramadanAt } from './model';
import {
  continuesAt,
  LONGEST_TASK,
  MOST_TASKS,
  fitted,
  planFor,
  READING,
  restOf,
  tasksOn,
  tickOf,
  withoutTask,
  withPortion,
  withSpread,
  withTick,
  type RamadanPlan,
} from './plan';
import { IDEAS, PLAN_TEXTS } from './plan-texts';
import { compare, lastOf, partOf, START, SURAHS, VERSES, type Portion } from './quran';
import { SURAH_NAMES } from './surah-names';

/** What to read and to do on each day of Ramadan, to tick off. */
export function DayPlan() {
  const { l10nFor, settings, personal, today, changeSettings } = useApp();
  const { l10n, text } = useScience(PLAN_TEXTS);
  const { year, first, length } = ramadanAt(today);
  const current = Math.max(1, today - first + 1);
  const [chosen, setChosen] = useState<number>();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [daily, setDaily] = useState(true);
  /** What was there before, and what has happened. */
  const [undo, setUndo] = useState<{ plan: RamadanPlan; message: string }>();
  // The pages of the website are written without anybody's data.
  if (personal.status !== 'ready') return null;

  const number = chosen ?? current;
  const plan = fitted(planFor(settings.ramadanPlan, year), length);
  const portion = plan.portions[number];
  const tasks = tasksOn(plan, number);
  const { primary } = settings;
  const store = (ramadanPlan: RamadanPlan) => {
    setUndo(undefined);
    changeSettings({ ramadanPlan });
  };
  const show = (day: number) => {
    setChosen(day);
    setEditing(false);
  };
  const dateOf = (day: number) => {
    const at = first + day - 1;
    return `${l10n.weekday(engine.weekday(at))}${l10n.locale === 'fa' ? '' : ','} ${l10nFor(primary).dayAndMonth(engine.fromDayNumber(at, primary))}`;
  };
  const surahName = (surah: number) => SURAH_NAMES[l10n.locale][surah - 1]!;
  const versesOf = ({ from, to }: Portion) =>
    compare(from, to) === 0
      ? text('single', { surah: surahName(from[0]), verse: from[1] })
      : from[0] === to[0]
        ? text('one', { surah: surahName(from[0]), from: from[1], to: to[1] })
        : text('several', {
            first: surahName(from[0]),
            from: from[1],
            last: surahName(to[0]),
            to: to[1],
          });
  const nameOf = (item: Portion) => {
    const part = partOf(item);
    return part === undefined ? versesOf(item) : text('part', { part, verses: versesOf(item) });
  };
  const isDone = (day: number, id: string) => plan.done.includes(tickOf(day, id));
  const tick = (id: string, done: boolean) => store(withTick(plan, tickOf(number, id), done));
  const add = (wanted: string) => {
    const task = { id: crypto.randomUUID(), text: wanted, ...(daily ? {} : { day: number }) };
    store({ ...plan, tasks: [...plan.tasks, task] });
  };
  const planned = Object.keys(plan.portions).map(Number);
  const rest = restOf(plan, current);
  const whole = compare(rest.from, START) === 0;
  const ideas = IDEAS.map((idea) => text(idea)).filter(
    (idea) => !tasks.some((task) => task.text === idea),
  );

  return (
    <section className="panel ramadan-plan checklist">
      <PanelTitle icon={BookOpen}>{text('title')}</PanelTitle>
      <p className="hint">{text('lead', { year })}</p>
      <div className="ramadan-years">
        <IconButton
          icon={l10n.locale === 'fa' ? ChevronRight : ChevronLeft}
          label={text('earlier')}
          disabled={number <= 1}
          onClick={() => show(number - 1)}
        />
        <h3 aria-live="polite">{text('day', { number, date: dateOf(number) })}</h3>
        <IconButton
          icon={l10n.locale === 'fa' ? ChevronLeft : ChevronRight}
          label={text('later')}
          disabled={number >= length}
          onClick={() => show(number + 1)}
        />
      </div>

      <div className="ramadan-undo">
        <p role="status">{undo?.message}</p>
        {undo && (
          <button type="button" onClick={() => store(undo.plan)}>
            <RotateCcw size={18} aria-hidden="true" />
            {text('undo')}
          </button>
        )}
      </div>
      {portion && (
        <ul className="checklist-tasks">
          <li>
            <label>
              <input
                type="checkbox"
                checked={isDone(number, READING)}
                onChange={(e) => tick(READING, e.target.checked)}
              />
              <span>
                <bdi>{nameOf(portion)}</bdi>
                <small>{text('read')}</small>
              </span>
            </label>
            <IconButton
              icon={editing ? Check : Pencil}
              label={text(editing ? 'ready' : 'change')}
              onClick={() => setEditing(!editing)}
            />
            <IconButton
              icon={X}
              label={text('clear')}
              onClick={() => {
                setEditing(false);
                store(withPortion(plan, number));
              }}
            />
          </li>
        </ul>
      )}
      {portion && editing && (
        <Verses
          portion={portion}
          surahName={surahName}
          onChange={(next) => store(withPortion(plan, number, next))}
        />
      )}
      {!portion && (
        <p>
          <button
            type="button"
            onClick={() => {
              const from = continuesAt(plan, number);
              store(withPortion(plan, number, { from, to: lastOf(from[0]) }));
              setEditing(true);
            }}
          >
            <BookOpen size={18} aria-hidden="true" />
            {text('choose')}
          </button>
        </p>
      )}

      <h3>{text('tasks')}</h3>
      {tasks.length > 0 && (
        <ul className="checklist-tasks">
          {tasks.map(({ id, text: name, day }) => (
            <li key={id}>
              <label>
                <input
                  type="checkbox"
                  checked={isDone(number, id)}
                  onChange={(e) => tick(id, e.target.checked)}
                />
                <span>
                  <bdi>{name}</bdi>
                  {day === undefined && <small>{text('daily')}</small>}
                </span>
              </label>
              <IconButton
                icon={Trash2}
                label={text(day === undefined ? 'removeDaily' : 'remove', { name })}
                onClick={() => {
                  store(withoutTask(plan, id));
                  setUndo({ plan, message: text('removed', { name }) });
                }}
              />
            </li>
          ))}
        </ul>
      )}
      {plan.tasks.length < MOST_TASKS ? (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const wanted = draft.trim();
              if (!wanted) return;
              add(wanted);
              setDraft('');
            }}
          >
            <label>
              {text('own')}
              <input
                dir="auto"
                autoComplete="off"
                maxLength={LONGEST_TASK}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
            </label>
            <button type="submit">
              <Plus size={18} aria-hidden="true" />
              {text('add')}
            </button>
          </form>
          <label className="ramadan-daily">
            <input type="checkbox" checked={daily} onChange={(e) => setDaily(e.target.checked)} />{' '}
            {text('daily')}
          </label>
          {ideas.length > 0 && (
            <div className="ramadan-ideas" role="group" aria-label={text('ideas')}>
              {ideas.map((idea) => (
                <button key={idea} type="button" onClick={() => add(idea)}>
                  <Plus size={16} aria-hidden="true" />
                  {idea}
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        <p className="hint">{text('full')}</p>
      )}

      <h3>{text('all')}</h3>
      {rest.day <= length && (
        <p>
          <button
            type="button"
            onClick={() => {
              store(withSpread(plan, current, length));
              setUndo({ plan, message: text('spread') });
              setEditing(false);
            }}
          >
            <BookOpen size={18} aria-hidden="true" />
            {text(whole ? 'whole' : 'rest', {
              number: rest.day,
              verse: `${surahName(rest.from[0])} ${l10n.number(rest.from[1])}`,
            })}
          </button>
        </p>
      )}
      {planned.length > 0 && (
        <details>
          <summary>
            {text('progress', {
              done: planned.filter((day) => isDone(day, READING)).length,
              count: planned.length,
            })}
          </summary>
          <ul className="ramadan-portions">
            {planned.map((day) => (
              <li key={day}>
                <button type="button" className="quiet" onClick={() => show(day)}>
                  {text('day', { number: day, date: dateOf(day) })}
                </button>
                <span>
                  {nameOf(plan.portions[day]!)}{' '}
                  {isDone(day, READING) && (
                    <Check size={16} role="img" aria-label={text('isDone')} />
                  )}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function Verses(props: {
  portion: Portion;
  surahName: (surah: number) => string;
  onChange: (portion: Portion) => void;
}) {
  const { portion, surahName, onChange } = props;
  const { l10n, text } = useScience(PLAN_TEXTS);
  const { from, to } = portion;
  const versesOf = (surah: number) => Array.from({ length: VERSES[surah - 1]! }, (_, i) => i + 1);
  // The end never comes before the beginning.
  const begin = (next: Portion['from']) =>
    onChange({ from: next, to: compare(next, to) > 0 ? lastOf(next[0]) : to });
  const named = (surah: number) => `${l10n.number(surah)}. ${surahName(surah)}`;
  return (
    <div className="ramadan-verses">
      <Choice
        label={text('fromSurah')}
        value={from[0]}
        options={SURAHS}
        name={named}
        onChange={(surah) => begin([surah, 1])}
      />
      <Choice
        label={text('fromVerse')}
        value={from[1]}
        options={versesOf(from[0])}
        name={(verse) => l10n.number(verse)}
        onChange={(verse) => begin([from[0], verse])}
      />
      <Choice
        label={text('toSurah')}
        value={to[0]}
        options={SURAHS.filter((surah) => surah >= from[0])}
        name={named}
        onChange={(surah) => onChange({ from, to: lastOf(surah) })}
      />
      <Choice
        label={text('toVerse')}
        value={to[1]}
        options={versesOf(to[0]).filter((verse) => compare([to[0], verse], from) >= 0)}
        name={(verse) => l10n.number(verse)}
        onChange={(verse) => onChange({ from, to: [to[0], verse] })}
      />
    </div>
  );
}
