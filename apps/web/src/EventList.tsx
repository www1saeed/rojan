import { titleOf } from './people/titles';
import type { DayNumber } from '@rojan/calendar-core';
import type { PersonalOccurrence } from '@rojan/event-engine';
import { CardButton } from './cards/CardButton';
import { cardFor } from './cards/occasion-cards';
import { useApp } from './context';
import { eventColor, isFromDevice } from './device-occurrence';
import { PlaceLink } from './PlaceLink';
import { useScience } from './science/use-science';
import { isTaskEvent, taskOf, withDone } from './tasks/model';
import './tasks/tasks.css';
import { TEXTS } from './tasks/texts';

/** Events on one day; each opens the form. */
export function EventList(props: {
  day: DayNumber;
  occurrences: readonly PersonalOccurrence[];
  /** Offers greeting cards for birthdays. */
  cards?: boolean;
}) {
  const { l10n, category, openEvent, personal, change, today } = useApp();
  const { text } = useScience(TEXTS);
  const { day, occurrences, cards } = props;
  const timeOn = ({ time, firstDay, lastDay }: PersonalOccurrence): string => {
    if (!time) return '';
    const values = { start: l10n.number(time.start), end: l10n.number(time.end) };
    if (day === firstDay && time.start === time.end) return l10n.number(time.start);
    if (day === firstDay) {
      return l10n.text(day === lastDay ? 'event.time' : 'event.time.from', values);
    }
    return day === lastDay ? l10n.text('event.time.until', values) : '';
  };
  return (
    <ul className="events">
      {occurrences.map((occurrence) => {
        const { event, step } = occurrence;
        const found = category(event.categoryId);
        const time = timeOn(occurrence);
        const card = cards && cardFor(occurrence);
        const task = isTaskEvent(event) ? taskOf(event, personal.data) : undefined;
        return (
          <li
            key={`${event.id}-${step}`}
            data-color={found?.color ?? 'none'}
            style={eventColor(occurrence)}
          >
            {/* Of a repeating task, what is still to come cannot be done yet. */}
            {task && (step === 0 || occurrence.eventDay <= today) && (
              <input
                type="checkbox"
                className="task-tick"
                aria-label={text('tick', { title: task.title })}
                checked={false}
                onChange={() =>
                  void change(
                    withDone(task, true, personal.data, {
                      now: new Date().toISOString(),
                      today,
                      day: occurrence.eventDay,
                    }),
                    text('ticked', { title: task.title }),
                  )
                }
              />
            )}
            <button type="button" onClick={() => openEvent(occurrence)}>
              {time && (
                <time>
                  <bdi>{time}</bdi>
                </time>
              )}
              <bdi>{task ? task.title : titleOf(l10n, occurrence)}</bdi>
              {found && <span className="hint">{found.name}</span>}
              {isFromDevice(occurrence) && (
                <span className="hint">{l10n.text('device.label')}</span>
              )}
            </button>
            {event.location && <PlaceLink location={event.location} />}
            {card && <CardButton start={card} title={event.title} />}
          </li>
        );
      })}
    </ul>
  );
}
