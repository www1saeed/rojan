import type { Recurrence, Task, TaskList } from '@rojan/event-engine';
import type { Localizer } from '@rojan/localization';
import {
  Check,
  ListPlus,
  Pencil,
  Plus,
  Repeat,
  SkipForward,
  SquareCheckBig,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useMinute } from '../browser-state';
import { engine } from '../calendar';
import { useApp } from '../context';
import { to } from '../pages/addresses';
import { IconButton } from '../IconButton';
import { PanelTitle } from '../PanelTitle';
import { useScience } from '../science/use-science';
import { viewerZone } from '../settings';
import { ShareTasks } from '../share/ShareTasks';
import { repetition } from '../table-file';
import {
  dayOf,
  newSteps,
  readTask,
  sorted,
  withDone,
  withoutList,
  withoutThisTime,
  withStep,
} from './model';
import { PhraseInput } from './PhraseInput';
import { SavedPhrases } from './SavedPhrases';
import { remember, replaceTitle } from './phrases';
import { TEXTS } from './texts';
import './tasks.css';

const TEMPLATES = ['travel', 'shopping', 'guests'] as const;
const nowText = () => new Date().toISOString();

/** Everything there is to do. */
export default function TasksView() {
  const { personal, today, change, openTask } = useApp();
  const { l10n, text } = useScience(TEXTS);
  const { tasks = [], lists = [], templates = [] } = personal.data;
  const [chosen, setChosen] = useState('');
  // The list can be deleted elsewhere, or by "undo".
  const list = lists.find(({ id }) => id === chosen);
  const shown = list ? tasks.filter(({ listId }) => listId === list.id) : tasks;
  const { open, done } = sorted(shown, today);
  const ready = personal.status === 'ready';

  return (
    <article className="tasks">
      <header>
        <h1>{text('title')}</h1>
        <p>{text('lead')}</p>
      </header>
      <section className="panel">
        <NewTask listId={list?.id} disabled={!ready} />
      </section>
      <Lists lists={lists} chosen={list} onChoose={setChosen} />
      {ready && open.length === 0 && <p className="empty">{text('none')}</p>}
      {open.map(({ group, tasks }) => (
        <section key={group} className="panel" data-group={group}>
          <h2>
            {text(group)} <span className="chip">{l10n.number(tasks.length)}</span>
          </h2>
          <ul className="task-list">
            {tasks.map((task) => (
              <Item key={task.id} task={task} lists={list ? [] : lists} />
            ))}
          </ul>
        </section>
      ))}
      {done.length > 0 && (
        <details className="panel">
          <summary>{text('done', { count: done.length })}</summary>
          <ul className="task-list">
            {done.map((task) => (
              <Item key={task.id} task={task} lists={list ? [] : lists} />
            ))}
          </ul>
          <button
            type="button"
            className="danger"
            onClick={() =>
              void change({ tasks: { remove: done.map(({ id }) => id) } }, text('cleared'))
            }
          >
            <Trash2 size={18} aria-hidden="true" />
            {text('clear')}
          </button>
        </details>
      )}
      <section className="panel task-templates">
        <PanelTitle icon={SquareCheckBig}>{text('templates')}</PanelTitle>
        <div className="card-actions">
          {[...templates]
            .sort((a, b) => a.title.localeCompare(b.title, l10n.locale))
            .map(({ id, title, items }) => (
              <span key={id} className="own-template">
                <button
                  type="button"
                  onClick={() =>
                    openTask({
                      title,
                      steps: items.map((item) => ({
                        id: crypto.randomUUID(),
                        text: item,
                        done: false,
                      })),
                      ...(list ? { listId: list.id } : {}),
                    })
                  }
                >
                  <bdi>{title}</bdi>
                </button>
                <IconButton
                  icon={X}
                  label={text('templateDelete', { title })}
                  onClick={() =>
                    void change({ templates: { remove: [id] } }, text('deleted', { title }))
                  }
                />
              </span>
            ))}
          {TEMPLATES.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() =>
                openTask({
                  title: text(`template.${name}`),
                  steps: newSteps(text(`template.${name}.items`).split('\n')),
                  ...(list ? { listId: list.id } : {}),
                })
              }
            >
              {text(`template.${name}`)}
            </button>
          ))}
        </div>
        <p className="hint">{text('templateHint')}</p>
        <p className="hint">
          <a href={to('nowruz', l10n.locale)}>{text('nowruz')}</a>
        </p>
      </section>
      {ready && <SavedPhrases />}
    </article>
  );
}

/** One line is enough; a day in it is understood. */
function NewTask({ listId, disabled }: { listId: string | undefined; disabled: boolean }) {
  const { settings, today, personal, change, openTask } = useApp();
  const { l10n, text } = useScience(TEXTS);
  const [input, setInput] = useState('');
  const now = useMinute();
  const read = readTask(input, settings, { today, now, zone: viewerZone(settings) });
  const task = { ...read, ...(listId ? { listId } : {}) };
  const day = dayOf(read as Task);
  const add = async () => {
    if (!read.title) return;
    const at = nowText();
    const put = [{ ...task, id: crypto.randomUUID(), createdAt: at, updatedAt: at }];
    const kept = { tasks: { put }, ...remember(personal.data, [read.title], at) };
    if (await change(kept, text('saved', { title: read.title }))) setInput('');
  };
  return (
    <form
      className="task-new"
      onSubmit={(e) => {
        e.preventDefault();
        void add();
      }}
    >
      <label>
        {text('new')}
        <PhraseInput
          enterKeyHint="done"
          query={read.title}
          placeholder={text('example')}
          value={input}
          disabled={disabled}
          onChange={setInput}
          // A day and a time next to the text stay.
          onPick={(phrase) => setInput(replaceTitle(input, read.title, phrase))}
        />
      </label>
      <button type="submit" className="primary" disabled={disabled || !read.title}>
        <Plus size={18} aria-hidden="true" />
        {text('add')}
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          openTask(task);
          setInput('');
        }}
      >
        <ListPlus size={18} aria-hidden="true" />
        {text('more')}
      </button>
      <p role="status" className="hint">
        {day !== undefined &&
          text('understood', {
            date: [
              l10n.weekday(engine.weekday(day)),
              l10n.date(engine.fromDayNumber(day, settings.primary)),
              ...(read.time ? [l10n.number(read.time.at)] : []),
              ...(read.recurrence ? [ruleText(read.recurrence, { l10n, text })] : []),
            ].join(l10n.text('list.separator')),
          })}
      </p>
    </form>
  );
}

function Lists(props: {
  lists: readonly TaskList[];
  chosen: TaskList | undefined;
  onChoose: (id: string) => void;
}) {
  const { personal, change } = useApp();
  const { text } = useScience(TEXTS);
  const { lists, chosen, onChoose } = props;
  const [name, setName] = useState<string | null>(null);
  const [renames, setRenames] = useState(false);
  const inList = (personal.data.tasks ?? []).filter(
    ({ listId, doneAt }) => !doneAt && listId === chosen?.id,
  );
  const store = async () => {
    const wanted = name?.trim();
    if (!wanted) return;
    const now = nowText();
    const list =
      renames && chosen
        ? { ...chosen, name: wanted, updatedAt: now }
        : { id: crypto.randomUUID(), name: wanted, createdAt: now, updatedAt: now };
    const message = text(renames ? 'listRenamed' : 'listAdded', { name: wanted });
    if (!(await change({ lists: { put: [list] } }, message))) return;
    onChoose(list.id);
    setName(null);
  };
  const begin = (rename: boolean) => {
    setRenames(rename);
    setName(rename ? chosen!.name : '');
  };
  return (
    <section className="task-lists" aria-label={text('lists')}>
      <div className="chips">
        {lists.length > 0 &&
          [undefined, ...lists].map((list) => (
            <button
              key={list?.id ?? ''}
              type="button"
              className="chip"
              aria-pressed={chosen?.id === list?.id}
              onClick={() => onChoose(list?.id ?? '')}
            >
              <bdi>{list?.name ?? text('all')}</bdi>
            </button>
          ))}
        <button type="button" className="chip" onClick={() => begin(false)}>
          <ListPlus size={16} aria-hidden="true" />
          {text('newList')}
        </button>
      </div>
      {name !== null && (
        <form
          className="task-new"
          onSubmit={(e) => {
            e.preventDefault();
            void store();
          }}
        >
          <label>
            {text('listName')}
            <input
              dir="auto"
              autoComplete="off"
              autoFocus
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <button type="submit" className="primary" disabled={!name.trim()}>
            <Check size={18} aria-hidden="true" />
            {text(renames ? 'renameList' : 'add')}
          </button>
        </form>
      )}
      {chosen && name === null && (
        <div className="card-actions">
          <button type="button" onClick={() => begin(true)}>
            <Pencil size={18} aria-hidden="true" />
            {text('renameList')}
          </button>
          <button
            type="button"
            className="danger"
            onClick={() =>
              void change(
                withoutList(personal.data, chosen.id, nowText()),
                text('listDeleted', { name: chosen.name }),
              )
            }
          >
            <Trash2 size={18} aria-hidden="true" />
            {text('deleteList')}
          </button>
          {inList.length > 0 && <ShareTasks key={chosen.id} name={chosen.name} tasks={inList} />}
        </div>
      )}
    </section>
  );
}

function Item({ task, lists }: { task: Task; lists: readonly TaskList[] }) {
  const { settings, personal, today, change, openTask } = useApp();
  const { l10n, text } = useScience(TEXTS);
  const { title, steps = [], time, listId, recurrence, doneAt } = task;
  const day = dayOf(task);
  const list = lists.find(({ id }) => id === listId);
  const ready = steps.filter(({ done }) => done).length;
  const progress = text('progress', { done: ready, count: steps.length });
  return (
    <li>
      <div className="task-line">
        <input
          type="checkbox"
          aria-label={text('tick', { title })}
          checked={doneAt !== undefined}
          onChange={(e) =>
            void change(
              withDone(task, e.target.checked, personal.data, { now: nowText(), today }),
              text(e.target.checked ? 'ticked' : 'unticked', { title }),
            )
          }
        />
        <button type="button" onClick={() => openTask(task)}>
          <bdi>{title}</bdi>
          <small>
            {day !== undefined && (
              <span>
                {l10n.weekday(engine.weekday(day))}
                {l10n.text('list.separator')}
                {l10n.date(engine.fromDayNumber(day, settings.primary))}
                {time && ` · ${l10n.number(time.at)}`}
              </span>
            )}
            {recurrence && (
              <span>
                <Repeat size={14} aria-hidden="true" /> {ruleText(recurrence, { l10n, text })}
              </span>
            )}
            {list && <span className="chip">{list.name}</span>}
          </small>
        </button>
        {recurrence && !doneAt && (
          <IconButton
            icon={SkipForward}
            label={text('skip', { title })}
            onClick={() => {
              const next = withoutThisTime(task, { now: nowText(), today });
              // Without another day, there is nothing left to do.
              void change(
                next ?? { tasks: { remove: [task.id] } },
                text(next ? 'skipped' : 'deleted', { title }),
              );
            }}
          />
        )}
      </div>
      {steps.length > 0 && (
        <details>
          <summary>
            <progress value={ready} max={steps.length} aria-label={progress} />
            {progress}
          </summary>
          <ul>
            {steps.map((step) => (
              <li key={step.id}>
                <label>
                  <input
                    type="checkbox"
                    checked={step.done}
                    onChange={(e) =>
                      void change(
                        withStep(task, step.id, e.target.checked, nowText()),
                        text(e.target.checked ? 'ticked' : 'unticked', { title: step.text }),
                      )
                    }
                  />
                  <bdi>{step.text}</bdi>
                </label>
              </li>
            ))}
          </ul>
        </details>
      )}
    </li>
  );
}

function ruleText(
  rule: Recurrence,
  { l10n, text }: { l10n: Localizer; text: (key: 'every', values: { count: number }) => string },
): string {
  const { interval } = rule;
  return [
    repetition(rule, l10n),
    ...(interval > 1 ? [text('every', { count: interval })] : []),
  ].join(l10n.text('list.separator'));
}
