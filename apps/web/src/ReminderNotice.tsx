import { Bell, CalendarDays, Check, CheckCheck } from 'lucide-react';
import type { PersonalOccurrence } from '@rojan/event-engine';
import { CardButton } from './cards/CardButton';
import { cardFor } from './cards/occasion-cards';
import { useApp } from './context';
import type { Reminders } from './reminders';
import { useScience } from './science/use-science';
import { taskOf, withDone } from './tasks/model';
import { TEXTS } from './tasks/texts';

/** Reminders that are due or were missed while the app was closed. */
export function ReminderNotice(props: {
  reminders: Reminders;
  describe: (occurrence: PersonalOccurrence) => string;
}) {
  const { l10n, openEvent, personal, change } = useApp();
  const { text } = useScience(TEXTS);
  const { reminders, describe } = props;
  const { open, dismiss } = reminders;
  if (open.length === 0) return null;
  /** "Done" also ticks off what is a task. */
  const finish = async (found: readonly PersonalOccurrence[]) => {
    const now = new Date().toISOString();
    const tasks = found.flatMap(({ event }) => taskOf(event, personal.data) ?? []);
    if (tasks.length > 0) {
      const put = tasks.flatMap((task) => withDone(task, true, now).tasks!.put!);
      const title = tasks.map((task) => task.title).join(l10n.text('list.separator'));
      if (!(await change({ tasks: { put } }, text('ticked', { title })))) return;
    }
    await dismiss(found.map(({ event }) => event.id));
  };
  return (
    <section className="notice reminders" aria-labelledby="reminders-title">
      <h2 id="reminders-title">
        <Bell size={18} aria-hidden="true" />
        {l10n.text('reminders.title')}
      </h2>
      <ul>
        {open.map((occurrence) => {
          const { id, title } = occurrence.event;
          const card = cardFor(occurrence);
          return (
            <li key={id}>
              <span>
                <strong>
                  <bdi>{title}</bdi>
                </strong>{' '}
                <span className="hint">{describe(occurrence)}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  dismiss([id]);
                  openEvent(occurrence);
                }}
              >
                <CalendarDays size={18} aria-hidden="true" />
                {l10n.text('reminders.open')}
              </button>
              {card && <CardButton start={card} title={title} onOpen={() => dismiss([id])} />}
              <button type="button" className="quiet" onClick={() => void finish([occurrence])}>
                <Check size={18} aria-hidden="true" />
                {l10n.text('reminders.done')}
              </button>
            </li>
          );
        })}
      </ul>
      {open.length > 1 && (
        <button type="button" className="quiet" onClick={() => void finish(open)}>
          <CheckCheck size={18} aria-hidden="true" />
          {l10n.text('reminders.allDone')}
        </button>
      )}
    </section>
  );
}
