import { BellPlus, X } from 'lucide-react';
import { DAY_MINUTES, MAX_REMINDERS } from '@rojan/event-engine';
import type { Localizer } from '@rojan/localization';
import { useApp } from './context';
import { newReminder, type EventDraft, type ReminderDraft } from './event-draft';
import { requestNotifications } from './notifications';
import { IconButton } from './IconButton';
import { ReminderStatus } from './ReminderStatus';
import { TimeInput } from './TimeInput';

const WEEK_MINUTES = 7 * DAY_MINUTES;
const MINUTES = [0, 5, 10, 15, 30, 60, 120, DAY_MINUTES, 2 * DAY_MINUTES, WEEK_MINUTES];
const DAYS = [0, 1, 2, 7];

function lead(l10n: Localizer, minutes: number): string {
  const units = [
    [WEEK_MINUTES, 'week', 'weeks'],
    [DAY_MINUTES, 'day1', 'days'],
    [60, 'hour', 'hours'],
    [1, 'minute', 'minutes'],
  ] as const;
  const [size, one, many] = units.find(([unit]) => minutes % unit === 0)!;
  const count = minutes / size;
  return l10n.text(`reminder.${count === 1 ? one : many}`, { count });
}

const withValue = (options: readonly number[], value: number): number[] =>
  [...new Set([...options, value])].sort((a, b) => a - b);

export function ReminderFields(props: {
  draft: EventDraft;
  set: (part: Partial<EventDraft>) => void;
}) {
  const { l10n } = useApp();
  const { draft, set } = props;
  const { reminders, allDay } = draft;
  const change = (index: number, part: Partial<ReminderDraft>) =>
    set({ reminders: reminders.map((r, i) => (i === index ? { ...r, ...part } : r)) });

  return (
    <fieldset>
      <legend>{l10n.text('reminders.title')}</legend>
      <div className="reminder-fields">
        {reminders.map((reminder, index) => {
          const name = l10n.text('reminder.number', { number: index + 1 });
          return (
            <div key={index} role="group" aria-label={name}>
              {allDay ? (
                <>
                  <select
                    aria-label={l10n.text('reminder.day')}
                    value={reminder.days}
                    onChange={(e) => change(index, { days: Number(e.target.value) })}
                  >
                    {withValue(DAYS, reminder.days).map((days) => (
                      <option key={days} value={days}>
                        {days === 0
                          ? l10n.text('reminder.sameDay')
                          : lead(l10n, days * DAY_MINUTES)}
                      </option>
                    ))}
                  </select>
                  <TimeInput
                    label={l10n.text('reminder.time')}
                    value={reminder.time}
                    onChange={(time) => change(index, { time })}
                  />
                </>
              ) : (
                <select
                  aria-label={l10n.text('reminder.lead')}
                  value={reminder.minutes}
                  onChange={(e) => change(index, { minutes: Number(e.target.value) })}
                >
                  {withValue(MINUTES, reminder.minutes).map((minutes) => (
                    <option key={minutes} value={minutes}>
                      {minutes === 0 ? l10n.text('reminder.start') : lead(l10n, minutes)}
                    </option>
                  ))}
                </select>
              )}
              <IconButton
                icon={X}
                label={l10n.text('reminder.remove')}
                onClick={() => set({ reminders: reminders.filter((_, i) => i !== index) })}
              />
            </div>
          );
        })}
        {reminders.length < MAX_REMINDERS && (
          <button
            type="button"
            onClick={() => {
              set({ reminders: [...reminders, newReminder()] });
              void requestNotifications();
            }}
          >
            <BellPlus size={18} aria-hidden="true" />
            {l10n.text('reminder.add')}
          </button>
        )}
      </div>
      {reminders.length > 0 && <ReminderStatus />}
    </fieldset>
  );
}
