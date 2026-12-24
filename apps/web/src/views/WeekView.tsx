import { CALENDAR_KINDS } from '@rojan/calendar-core';
import { engine, isRestDay } from '../calendar';
import { useApp, usePersonalEvents } from '../context';
import { OccasionNote, OccasionTitle } from '../DateList';
import { EventList } from '../EventList';

export function WeekView() {
  const { l10n, l10nFor, settings, selected, today, select, occasions } = useApp();
  const { primary } = settings;
  const week = engine.week(selected, settings.weekStart);
  const events = usePersonalEvents(week[0]!, week[6]!);
  const secondary = CALENDAR_KINDS.filter((c) => c !== primary && settings.secondary.includes(c));
  return (
    <>
      <ol className="week">
        {week.map((day) => {
          const found = occasions(day);
          const own = events.filter((o) => o.firstDay <= day && o.lastDay >= day);
          const red = isRestDay(day, primary) || found.some(({ event }) => event.isHoliday);
          return (
            <li key={day} data-selected={day === selected || undefined}>
              <button
                type="button"
                aria-pressed={day === selected}
                aria-current={day === today ? 'date' : undefined}
                data-red={red || undefined}
                onClick={() => select(day)}
              >
                <span>{l10n.weekday(engine.weekday(day))}</span>
                <strong>{l10n.dayAndMonth(engine.fromDayNumber(day, primary))}</strong>
              </button>
              <div>
                <p className="week-secondary">
                  {secondary.map((calendar) => (
                    <span key={calendar} data-calendar={calendar}>
                      {l10nFor(calendar).dayAndMonth(engine.fromDayNumber(day, calendar))}
                    </span>
                  ))}
                </p>
                {own.length > 0 && <EventList day={day} occurrences={own} />}
                {found.length > 0 && (
                  <ul className="occasions">
                    {found.map((occurrence) => (
                      <li key={occurrence.event.id}>
                        <OccasionTitle occurrence={occurrence} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <OccasionNote first={week[0]!} last={week[6]!} />
    </>
  );
}
