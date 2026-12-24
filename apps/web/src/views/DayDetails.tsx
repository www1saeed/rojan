import { Plus } from 'lucide-react';
import { engine } from '../calendar';
import { useApp, usePersonalEvents } from '../context';
import { DateList, OccasionNote, OccasionTitle } from '../DateList';
import { EventList } from '../EventList';
import { PrayerTimes } from '../PrayerTimes';

export function DayDetails() {
  const { l10n, settings, selected, occasions, createEvent } = useApp();
  const events = usePersonalEvents(selected);
  const found = occasions(selected);
  return (
    <section className="panel day" aria-label={l10n.text('day.selected')}>
      <h2>
        {l10n.weekday(engine.weekday(selected))}
        {settings.primary === 'gregorian' && settings.weekStart === 1 && (
          <span className="week-number">
            {l10n.text('day.week', { week: engine.isoWeek(selected).week })}
          </span>
        )}
      </h2>
      <DateList day={selected} />
      <div className="section-head">
        <h3>{l10n.text('event.list')}</h3>
        <button
          type="button"
          className="primary"
          data-tip={l10n.date(engine.fromDayNumber(selected, settings.primary))}
          onClick={() => createEvent(selected)}
        >
          <Plus size={18} aria-hidden="true" />
          {l10n.text('event.new')}
        </button>
      </div>
      {events.length > 0 ? (
        <EventList day={selected} occurrences={events} />
      ) : (
        <p className="empty">{l10n.text('event.none')}</p>
      )}
      <h3>{l10n.text('view.occasions')}</h3>
      {found.length > 0 ? (
        <ul className="occasions">
          {found.map((occurrence) => (
            <li key={occurrence.event.id}>
              <OccasionTitle occurrence={occurrence} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">{l10n.text('day.none')}</p>
      )}
      <OccasionNote first={selected} last={selected} />
      <PrayerTimes day={selected} />
    </section>
  );
}
