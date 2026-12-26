import { Hourglass, X } from 'lucide-react';
import { useMemo } from 'react';
import { engine } from '../calendar';
import { useApp } from '../context';
import { IconButton } from '../IconButton';
import { titleOf } from '../people/titles';
import { viewerZone, type Settings } from '../settings';
import './countdown.css';
import { countdownsOf, withCountdown } from './model';

/** Above the month: the days until the events that the user has chosen. */
export function Countdowns({ onChange }: { onChange: (change: Partial<Settings>) => void }) {
  const { l10n, settings, personal, today, openEvent } = useApp();
  const { countdowns } = settings;
  const zone = viewerZone(settings);
  const { events } = personal.data;
  const found = useMemo(
    () => countdownsOf(events, countdowns, today, zone),
    [events, countdowns, today, zone],
  );
  if (found.length === 0) return null;
  return (
    <ul className="countdowns" aria-label={l10n.text('countdown.title')}>
      {found.map(({ occurrence, days }) => {
        const { event, firstDay } = occurrence;
        return (
          <li key={event.id}>
            <Hourglass size={20} aria-hidden="true" />
            <button type="button" onClick={() => openEvent(occurrence)}>
              <strong>
                {days < 0
                  ? l10n.text('countdown.running')
                  : days === 0
                    ? l10n.text('countdown.today')
                    : days === 1
                      ? l10n.text('countdown.tomorrow')
                      : l10n.text('countdown.in', { days })}
              </strong>
              <bdi>{titleOf(l10n, occurrence)}</bdi>
              <span>
                {l10n.weekday(engine.weekday(firstDay))}
                {l10n.text('list.separator')}
                {l10n.date(engine.fromDayNumber(firstDay, settings.primary))}
              </span>
            </button>
            <IconButton
              icon={X}
              label={l10n.text('countdown.remove')}
              onClick={() => onChange({ countdowns: withCountdown(countdowns, event.id, false) })}
            />
          </li>
        );
      })}
    </ul>
  );
}
