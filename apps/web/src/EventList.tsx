import { titleOf } from './people/titles';
import type { DayNumber } from '@rojan/calendar-core';
import type { PersonalOccurrence } from '@rojan/event-engine';
import { CardButton } from './cards/CardButton';
import { cardFor } from './cards/occasion-cards';
import { useApp } from './context';
import { eventColor, isFromDevice } from './device-occurrence';
import { PlaceLink } from './PlaceLink';

/** Events on one day; each opens the form. */
export function EventList(props: {
  day: DayNumber;
  occurrences: readonly PersonalOccurrence[];
  /** Offers greeting cards for birthdays. */
  cards?: boolean;
}) {
  const { l10n, category, openEvent } = useApp();
  const { day, occurrences, cards } = props;
  const timeOn = ({ time, firstDay, lastDay }: PersonalOccurrence): string => {
    if (!time) return '';
    const values = { start: l10n.number(time.start), end: l10n.number(time.end) };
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
        return (
          <li
            key={`${event.id}-${step}`}
            data-color={found?.color ?? 'none'}
            style={eventColor(occurrence)}
          >
            <button type="button" onClick={() => openEvent(occurrence)}>
              {time && (
                <time>
                  <bdi>{time}</bdi>
                </time>
              )}
              <bdi>{titleOf(l10n, occurrence)}</bdi>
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
