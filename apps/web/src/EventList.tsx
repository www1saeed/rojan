import type { DayNumber } from '@rojan/calendar-core';
import type { PersonalOccurrence } from '@rojan/event-engine';
import { useApp } from './context';

/** Events on one day; each opens the form. */
export function EventList(props: { day: DayNumber; occurrences: readonly PersonalOccurrence[] }) {
  const { l10n, category, openEvent } = useApp();
  const { day, occurrences } = props;
  const timeOn = ({ time, firstDay, lastDay }: PersonalOccurrence): string => {
    if (!time) return '';
    const start = day === firstDay ? time.start : '';
    const end = day === lastDay ? time.end : '';
    return start || end ? l10n.number(`${start}–${end}`) : '';
  };
  return (
    <ul className="events">
      {occurrences.map((occurrence) => {
        const { event, step } = occurrence;
        const found = category(event.categoryId);
        const time = timeOn(occurrence);
        return (
          <li key={`${event.id}-${step}`} data-color={found?.color ?? 'none'}>
            <button type="button" onClick={() => openEvent(occurrence)}>
              {time && (
                <time>
                  <bdi dir="ltr">{time}</bdi>
                </time>
              )}
              <bdi>{event.title}</bdi>
              {found && <span className="hint">{found.name}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
