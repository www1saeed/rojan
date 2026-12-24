import type { PersonalOccurrence } from '@rojan/event-engine';
import { useApp } from './context';
import type { Reminders } from './reminders';

/** Reminders that are due or were missed while the app was closed. */
export function ReminderNotice(props: {
  reminders: Reminders;
  describe: (occurrence: PersonalOccurrence) => string;
}) {
  const { l10n, openEvent } = useApp();
  const { reminders, describe } = props;
  const { open, dismiss } = reminders;
  if (open.length === 0) return null;
  return (
    <section className="notice reminders" aria-labelledby="reminders-title">
      <h2 id="reminders-title">{l10n.text('reminders.title')}</h2>
      <ul>
        {open.map((occurrence) => {
          const { id, title } = occurrence.event;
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
                {l10n.text('reminders.open')}
              </button>
              <button type="button" className="quiet" onClick={() => dismiss([id])}>
                {l10n.text('reminders.done')}
              </button>
            </li>
          );
        })}
      </ul>
      {open.length > 1 && (
        <button
          type="button"
          className="quiet"
          onClick={() => dismiss(open.map(({ event }) => event.id))}
        >
          {l10n.text('reminders.allDone')}
        </button>
      )}
    </section>
  );
}
