import type { PersonalChange, Task } from '@rojan/event-engine';
import { CopyPlus, ListChecks } from 'lucide-react';
import { go } from '../browser-state';
import { engine } from '../calendar';
import { useApp } from '../context';
import { to } from '../pages/addresses';
import { PanelTitle } from '../PanelTitle';
import { useScience } from '../science/use-science';
import { repetition } from '../table-file';
import { dayOf } from '../tasks/model';
import { OtherApp } from './OtherApp';
import { newTasks, type TaskCopy } from './task-link';
import { TEXTS } from './texts';

/** The tasks of a link. Nothing is stored before the user agrees. */
export function SharedTasks({ copy, address }: { copy: TaskCopy; address: string }) {
  const { settings, personal, change } = useApp();
  const { l10n, text } = useScience(TEXTS);
  const { name, tasks } = copy;
  const title = name ?? tasks[0]!.title;
  const { tasks: own = [], lists = [] } = personal.data;
  const fresh = newTasks(tasks, own);
  const known = fresh.length === 0;
  const show = () => go(to('tasks', l10n.locale));

  const add = async () => {
    const now = new Date().toISOString();
    // A list with this name gets the tasks as well.
    const list = lists.find((item) => item.name === name);
    const id = list?.id ?? crypto.randomUUID();
    const put = fresh.map((task) => ({ ...task, ...(name ? { listId: id } : {}) }));
    const next: PersonalChange = {
      tasks: { put },
      ...(name && !list ? { lists: { put: [{ id, name, createdAt: now, updatedAt: now }] } } : {}),
    };
    if (await change(next, text('tasksAdded', { title }))) show();
  };
  const when = (task: Task): string => {
    const day = dayOf(task);
    return [
      ...(day === undefined
        ? []
        : [
            l10n.weekday(engine.weekday(day)),
            l10n.date(engine.fromDayNumber(day, settings.primary)),
          ]),
      ...(task.time ? [l10n.number(task.time.at)] : []),
      ...(task.recurrence ? [repetition(task.recurrence, l10n)] : []),
    ].join(l10n.text('list.separator'));
  };
  return (
    <>
      <section className="panel">
        <PanelTitle icon={ListChecks}>
          <bdi>{title}</bdi>
        </PanelTitle>
        <ul className="shared-tasks">
          {tasks.map((task) => (
            <li key={task.id}>
              {name && <bdi>{task.title}</bdi>}
              {task.due && <p className="hint">{when(task)}</p>}
              {task.notes && (
                <p className="shared-notes" dir="auto">
                  {task.notes}
                </p>
              )}
              {task.steps && (
                <ul>
                  {task.steps.map((step) => (
                    <li key={step.id}>
                      <span aria-hidden="true">{step.done ? '☑' : '☐'}</span> <bdi>{step.text}</bdi>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
        <p className="hint">{text('tasksStranger')}</p>
        {!known && fresh.length < tasks.length && (
          <p>{text('tasksSome', { count: fresh.length })}</p>
        )}
        {known ? (
          <>
            <p role="status">{text('tasksKnown')}</p>
            <button type="button" className="primary" onClick={show}>
              <ListChecks size={18} aria-hidden="true" />
              {text('tasksShow')}
            </button>
          </>
        ) : (
          <button
            type="button"
            className="primary"
            disabled={personal.status !== 'ready'}
            onClick={() => void add()}
          >
            <CopyPlus size={18} aria-hidden="true" />
            {text('tasksAdd')}
          </button>
        )}
      </section>
      {!known && <OtherApp address={address} />}
    </>
  );
}
