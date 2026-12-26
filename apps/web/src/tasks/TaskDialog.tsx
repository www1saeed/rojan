import { CALENDAR_KINDS } from '@rojan/calendar-core';
import {
  checkTask,
  dayToIso,
  FREQUENCIES,
  MAX_STEPS,
  type Checked,
  type Problem,
  type Recurrence,
  type Step,
  type Task,
} from '@rojan/event-engine';
import { BookmarkPlus, Check, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import { engine } from '../calendar';
import { Choice } from '../Choice';
import { useApp } from '../context';
import { DateInput } from '../DateInput';
import {
  buildEvent,
  dateFields,
  draftOf,
  newDraft,
  tryReadDate,
  withCalendar,
  type DateFields,
  type EventDraft,
} from '../event-draft';
import { IconButton } from '../IconButton';
import { askForReminders } from '../notification-state';
import { ReminderStatus } from '../ReminderStatus';
import { RepeatFields } from '../RepeatFields';
import { useScience } from '../science/use-science';
import { viewerZone } from '../settings';
import { ShareTasks } from '../share/ShareTasks';
import { TimeInput } from '../TimeInput';
import { dayOf, newSteps, taskEvents } from './model';
import { PhraseInput } from './PhraseInput';
import { remember } from './phrases';
import { TEXTS } from './texts';
import './tasks.css';

const NONE = 'none';
const REPEATS = ['never', ...FREQUENCIES] as const;
const ALL_DAY = [NONE, -540, 900] as const;
const TIMED = [NONE, 0, 10, 30, 60, 1440] as const;
type Reminder = (typeof ALL_DAY)[number] | (typeof TIMED)[number];

/** Creates or edits a task. */
export function TaskDialog({ task, onClose }: { task: Partial<Task>; onClose: () => void }) {
  const { settings, personal, change, today } = useApp();
  const { l10n, text } = useScience(TEXTS);
  const { primary } = settings;
  const { lists = [] } = personal.data;
  const ref = useRef<HTMLDialogElement>(null);
  const dirty = useRef(false);
  const lastInput = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const fields = (day: number): DateFields => dateFields(day, primary, l10n.number);
  const [title, setTitle] = useState(task.title ?? '');
  // The list can be gone, if another device has deleted it.
  const [listId, setListId] = useState(lists.find(({ id }) => id === task.listId)?.id ?? '');
  const [date, setDate] = useState<DateFields | null>(() => {
    const day = dayOf(task as Task);
    return day === undefined ? null : fields(day);
  });
  const [initialRepeat] = useState<EventDraft>(() => {
    const options = {
      calendar: primary,
      zone: viewerZone(settings),
      number: l10n.number,
      weekStart: settings.weekStart,
    };
    const { due, recurrence } = task;
    if (!due || !recurrence) return newDraft(dayOf(task) ?? today, options);
    const times = { createdAt: '', updatedAt: '' };
    return draftOf(
      { id: '', title: '', startDate: due, endDate: due, recurrence, ...times },
      options,
    );
  });
  const [repeat, setRepeat] = useState(initialRepeat);
  const [time, setTime] = useState(task.time?.at ?? '');
  const [reminder, setReminder] = useState<Reminder>((task.reminder ?? NONE) as Reminder);
  const [notes, setNotes] = useState(task.notes ?? '');
  const [steps, setSteps] = useState<readonly Step[]>(task.steps ?? []);
  const [draft, setDraft] = useState('');
  const [problem, setProblem] = useState<Problem | null>(null);

  const known: readonly Reminder[] = time ? TIMED : ALL_DAY;
  // A choice for a time makes no sense without one, and the other way round.
  const remind = known.includes(reminder) ? reminder : reminder === task.reminder ? reminder : NONE;
  const options = known.includes(remind) ? known : [...known, remind];
  const nameOf = (option: Reminder): string => {
    if (option === NONE) return text('never');
    if (!time && option === -540) return text('morning');
    if (!time && option === 900) return text('evening');
    if (option === 0) return text('onTime');
    if (option === 60) return text('hour');
    if (option === 1440) return text('dayBefore');
    return text('before', { count: option });
  };

  const typedDay = date ? tryReadDate(date, primary) : undefined;
  // The day of the task is where the series begins.
  const begin =
    typedDay === undefined ? undefined : dateFields(typedDay, repeat.calendar, l10n.number);
  const series: EventDraft = begin ? { ...repeat, start: begin, end: begin } : repeat;
  const byMonth = repeat.frequency === 'monthly' || repeat.frequency === 'yearly';
  /** The rule as it is to be stored. */
  const readRule = (day: number, now: string): Checked<Recurrence | undefined> => {
    if (repeat.frequency === 'never') return { value: undefined };
    const old = task.recurrence;
    const sameDay = old !== undefined && day === dayOf(task);
    if (sameDay && JSON.stringify(repeat) === JSON.stringify(initialRepeat)) return { value: old };
    const built = buildEvent({ ...series, title: '-' }, { id: '-', now });
    if ('problem' in built) return built;
    const rule = built.value.recurrence!;
    // The 31st stays the 31st, even if this month ended before it.
    const keeps =
      sameDay &&
      byMonth &&
      (['calendar', 'frequency', 'position'] as const).every(
        (part) => JSON.stringify(rule[part]) === JSON.stringify(old[part]),
      );
    return { value: keeps ? { ...rule, anchor: old.anchor } : rule };
  };

  const add = (texts: readonly string[]) => {
    setSteps((current) => [...current, ...newSteps(texts)].slice(0, MAX_STEPS));
    setDraft('');
  };
  const save = async () => {
    const day = typedDay;
    if (!title.trim()) return setProblem('title');
    if (date && day === undefined) return setProblem('date');
    // A time that cannot be read must not get lost without a word.
    const typed = ref.current?.querySelector<HTMLInputElement>('input.time')?.value ?? '';
    if (date && typed.trim() && !time) return setProblem('time');
    const now = new Date().toISOString();
    const rule = day === undefined ? { value: undefined } : readRule(day, now);
    if ('problem' in rule) return setProblem(rule.problem);
    const checked = checkTask(engine, {
      id: task.id ?? crypto.randomUUID(),
      title,
      notes: notes.trim(),
      listId,
      ...(day === undefined ? {} : { due: dayToIso(engine, day) }),
      // The zone stays, unless the time is another one.
      ...(time
        ? { time: time === task.time?.at ? task.time : { at: time, zone: viewerZone(settings) } }
        : {}),
      ...(remind === NONE ? {} : { reminder: remind }),
      recurrence: rule.value,
      steps: [...steps.filter((step) => step.text.trim()), ...newSteps([draft])].slice(
        0,
        MAX_STEPS,
      ),
      doneAt: task.doneAt,
      createdAt: task.createdAt ?? now,
      updatedAt: now,
    });
    if ('problem' in checked) {
      return setProblem(checked.problem === 'date' ? 'date' : 'malformed');
    }
    askForReminders(taskEvents([checked.value]));
    const before = new Set([
      task.id && task.title,
      // A new task has some already if it comes from a ready-made list.
      ...(task.steps ?? []).map((step) => step.text),
    ]);
    const { title: name, steps: items = [] } = checked.value;
    // Only what the user has written or changed here.
    const fresh = [name, ...items.map((step) => step.text)].filter((part) => !before.has(part));
    const stored = await change(
      { tasks: { put: [checked.value] }, ...remember(personal.data, fresh, now) },
      text('saved', { title: checked.value.title }),
    );
    if (stored) onClose();
  };
  const [kept, setKept] = useState('');
  const keepAsTemplate = async () => {
    const name = title.trim();
    const items = [...steps.map((step) => step.text), draft].map((item) => item.trim());
    const filled = items.filter(Boolean).slice(0, MAX_STEPS);
    if (!name || filled.length === 0) return setKept(text('templateEmpty'));
    const now = new Date().toISOString();
    // One with the same name is replaced.
    const old = personal.data.templates?.find((template) => template.title === name);
    const { id = crypto.randomUUID(), createdAt = now } = old ?? {};
    const put = [{ id, title: name, items: filled, createdAt, updatedAt: now }];
    const message = text('templateSaved', { title: name });
    if (await change({ templates: { put } }, message)) setKept(message);
  };
  const remove = async () => {
    const stored = await change(
      { tasks: { remove: [task.id!] } },
      text('deleted', { title: task.title! }),
    );
    if (stored) onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="task-dialog-title"
      onCancel={(e) => {
        // Escape must not discard input; the Cancel button does.
        if (dirty.current) e.preventDefault();
      }}
      onClose={(e) => {
        if (!e.currentTarget.open) onClose();
      }}
    >
      <form
        className="event-form task-form"
        noValidate
        onChange={() => {
          dirty.current = true;
          // It was about the form as it was then.
          setKept('');
        }}
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <h2 id="task-dialog-title">{text(task.id ? 'edit' : 'new')}</h2>
        <label>
          {text('name')}
          <PhraseInput
            value={title}
            aria-invalid={problem === 'title'}
            onChange={(next) => {
              dirty.current = true;
              setKept('');
              setTitle(next);
            }}
          />
        </label>
        {lists.length > 0 && (
          <Choice
            label={text('list')}
            value={listId}
            options={['', ...lists.map(({ id }) => id)]}
            name={(id) => lists.find((list) => list.id === id)?.name ?? text('noList')}
            onChange={setListId}
          />
        )}
        <fieldset className="task-steps">
          <legend>{text('steps')}</legend>
          {steps.length > 0 && (
            <ul>
              {steps.map((step, i) => {
                const set = (part: Partial<Step>) =>
                  setSteps(
                    steps.map((other) => (other.id === step.id ? { ...step, ...part } : other)),
                  );
                return (
                  <li key={step.id}>
                    <input
                      type="checkbox"
                      aria-label={text('stepDone', { number: i + 1 })}
                      checked={step.done}
                      onChange={(e) => set({ done: e.target.checked })}
                    />
                    <input
                      dir="auto"
                      autoComplete="off"
                      maxLength={300}
                      aria-label={text('step', { number: i + 1 })}
                      value={step.text}
                      onChange={(e) => set({ text: e.target.value })}
                    />
                    <IconButton
                      icon={X}
                      label={text('removeStep', { number: i + 1 })}
                      onClick={() => {
                        dirty.current = true;
                        setSteps(steps.filter(({ id }) => id !== step.id));
                        lastInput.current?.focus();
                      }}
                    />
                  </li>
                );
              })}
            </ul>
          )}
          {steps.length < MAX_STEPS ? (
            <div className="task-step-new">
              <PhraseInput
                ref={lastInput}
                placeholder={text('addStep')}
                aria-label={text('addStep')}
                value={draft}
                onChange={setDraft}
                onPick={(phrase) => {
                  dirty.current = true;
                  add([phrase]);
                }}
                onKeyDown={(e) => {
                  // Enter adds the item; it saves the task only when there is none to add.
                  if (e.key !== 'Enter' || !draft.trim() || e.nativeEvent.isComposing) return;
                  e.preventDefault();
                  add([draft]);
                }}
                onPaste={(e) => {
                  const lines = e.clipboardData.getData('text').split(/\r?\n/);
                  if (lines.filter((line) => line.trim()).length < 2) return;
                  e.preventDefault();
                  dirty.current = true;
                  add([draft, ...lines]);
                }}
              />
              <IconButton
                icon={Plus}
                label={text('addStep')}
                disabled={!draft.trim()}
                onClick={() => {
                  add([draft]);
                  lastInput.current?.focus();
                }}
              />
            </div>
          ) : (
            <p className="hint">{text('full', { count: MAX_STEPS })}</p>
          )}
          <p className="hint">{text('stepHint')}</p>
          <button type="button" onClick={() => void keepAsTemplate()}>
            <BookmarkPlus size={18} aria-hidden="true" />
            {text('templateKeep')}
          </button>
          <p role="status" className="hint">
            {kept}
          </p>
          {steps.some(({ done }) => done) && (
            <button
              type="button"
              onClick={() => {
                dirty.current = true;
                setSteps(steps.map((step) => ({ ...step, done: false })));
              }}
            >
              <RotateCcw size={18} aria-hidden="true" />
              {text('reset')}
            </button>
          )}
        </fieldset>
        <label className="check">
          <input
            type="checkbox"
            checked={date !== null}
            onChange={(e) => setDate(e.target.checked ? fields(today) : null)}
          />
          {text('hasDay')}
        </label>
        {date && (
          <>
            <div className="card-actions">
              {([0, 1] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => {
                    dirty.current = true;
                    setDate(fields(today + days));
                  }}
                >
                  {text(days === 0 ? 'today' : 'tomorrow')}
                </button>
              ))}
            </div>
            <div className="fields">
              <DateInput
                calendar={primary}
                value={date}
                invalid={problem === 'date'}
                onChange={setDate}
              />
              <label>
                {text('time')}
                <TimeInput
                  value={time}
                  onChange={(next) => {
                    dirty.current = true;
                    setTime(next);
                  }}
                />
              </label>
            </div>
            <Choice
              label={text('reminder')}
              value={remind}
              options={options}
              name={nameOf}
              onChange={setReminder}
            />
            {remind !== NONE && <ReminderStatus />}
            <Choice
              label={l10n.text('event.repeat')}
              value={repeat.frequency}
              options={REPEATS}
              name={(frequency) => l10n.text(`event.repeat.${frequency}`)}
              onChange={(frequency) => setRepeat({ ...repeat, frequency })}
            />
            {repeat.frequency !== 'never' && (
              <div className="task-repeat">
                {byMonth && (
                  <Choice
                    label={text('repeatIn')}
                    value={repeat.calendar}
                    options={CALENDAR_KINDS}
                    name={(calendar) => l10n.text(`calendar.${calendar}`)}
                    onChange={(calendar) =>
                      setRepeat(withCalendar(series, calendar, typedDay ?? today, l10n.number))
                    }
                  />
                )}
                <RepeatFields
                  draft={series}
                  problem={problem}
                  set={(part) => setRepeat({ ...repeat, ...part })}
                />
                <p className="hint">{text('repeatHint')}</p>
              </div>
            )}
          </>
        )}
        <label>
          {l10n.text('event.description')}
          <textarea
            dir="auto"
            rows={2}
            maxLength={20000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
        {task.id && <ShareTasks tasks={[task as Task]} unsaved={() => dirty.current} />}
        <p role="alert" className="error">
          {problem && l10n.text(`problem.${problem}`)}
        </p>
        <div className="actions sticky">
          <button type="submit" className="primary">
            <Check size={18} aria-hidden="true" />
            {l10n.text('event.save')}
          </button>
          <button type="button" onClick={onClose}>
            <X size={18} aria-hidden="true" />
            {l10n.text('event.cancel')}
          </button>
          {task.id && (
            <button type="button" className="danger" onClick={() => void remove()}>
              <Trash2 size={18} aria-hidden="true" />
              {l10n.text('event.delete')}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
