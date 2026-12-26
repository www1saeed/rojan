import { BellPlus, Check, ListChecks, Plus, RotateCcw, X } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../context';
import { IconButton } from '../IconButton';
import { askForReminders } from '../notification-state';
import { PanelTitle } from '../PanelTitle';
import { useScience } from '../science/use-science';
import { writeDay } from './dates';
import {
  eventIdOf,
  isTask,
  listFor,
  LONGEST_TASK,
  MOST_OWN,
  taskEvent,
  tasksOf,
  withDone,
  type NowruzList,
  type Task,
} from './list';
import { LIST_TEXTS } from './list-texts';
import type { Nowruz } from './model';

/** What there is to do before Nowruz, to tick off. */
export function Checklist({ nowruz }: { nowruz: Nowruz }) {
  const app = useApp();
  const { settings, changeSettings, personal, change, today } = app;
  const { text } = useScience(LIST_TEXTS);
  const [draft, setDraft] = useState('');
  const { year } = nowruz;
  const list = listFor(settings.nowruzList, year);
  const tasks = tasksOf(list, nowruz);
  const done = tasks.filter((task) => task.done).length;
  const set = (next: Partial<NowruzList>) => changeSettings({ nowruzList: { ...list, ...next } });

  const nameOf = (task: Task) => (isTask(task.id) ? text(`task.${task.id}`) : (task.text ?? ''));
  const drop = ({ id }: Task) =>
    isTask(id)
      ? set({ hidden: [...list.hidden, id] })
      : set({
          own: list.own.filter((item) => item.id !== id),
          done: list.done.filter((other) => other !== id),
        });
  const remind = (id: string, title: string, day: number) => {
    const event = taskEvent(id, { title, day, year, now: new Date().toISOString() });
    askForReminders([event]);
    void change({ events: { put: [event] } }, text('reminded', { name: title }));
  };
  const events = personal.status === 'ready' ? personal.data.events : undefined;

  return (
    <section className="panel checklist">
      <PanelTitle icon={ListChecks}>{text('title')}</PanelTitle>
      <p>{text('lead')}</p>
      {tasks.length > 0 && (
        <>
          <p role="status">
            <strong>
              {done === tasks.length
                ? text('all')
                : text('progress', { done, count: tasks.length })}
            </strong>
          </p>
          <progress value={done} max={tasks.length} aria-label={text('title')} />
        </>
      )}
      <ul className="checklist-tasks">
        {tasks.map((task) => {
          const { id, day } = task;
          const name = nameOf(task);
          const added = events?.some((event) => event.id === eventIdOf(year, id));
          return (
            <li key={id}>
              <label>
                <input
                  type="checkbox"
                  checked={task.done}
                  onChange={(e) =>
                    changeSettings({ nowruzList: withDone(list, id, e.target.checked) })
                  }
                />
                <span>
                  <bdi>{name}</bdi>
                  {day !== undefined && (
                    <small>{text('untilThen', { date: writeDay(app, day) })}</small>
                  )}
                </span>
              </label>
              {events && day !== undefined && day >= today && !task.done && (
                <IconButton
                  icon={added ? Check : BellPlus}
                  label={text(added ? 'reminded' : 'remind', { name })}
                  disabled={added}
                  onClick={() => remind(id, name, day)}
                />
              )}
              <IconButton
                icon={X}
                label={text(isTask(id) ? 'hide' : 'remove', { name })}
                onClick={() => drop(task)}
              />
            </li>
          );
        })}
      </ul>
      {list.own.length < MOST_OWN ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const wanted = draft.trim();
            if (!wanted) return;
            set({ own: [...list.own, { id: crypto.randomUUID(), text: wanted }] });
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
      ) : (
        <p className="hint">{text('full')}</p>
      )}
      {list.hidden.length > 0 && (
        <p>
          <button type="button" onClick={() => set({ hidden: [] })}>
            <RotateCcw size={18} aria-hidden="true" />
            {text('restore')}
          </button>
        </p>
      )}
    </section>
  );
}
