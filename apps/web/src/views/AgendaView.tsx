import { ChevronDown, Plus } from 'lucide-react';
import { useState } from 'react';
import { engine } from '../calendar';
import { useApp, usePersonalEvents } from '../context';
import { EventList } from '../EventList';

const PAGE = 90;

/** The user's events from the selected day on. */
export function AgendaView() {
  const { l10n, settings, selected, createEvent } = useApp();
  const [days, setDays] = useState(PAGE);
  const last = Math.min(selected + days - 1, engine.range.last);
  const found = usePersonalEvents(selected, last);
  // An event that is already under way is listed on the first day.
  const starts = [...new Set(found.map((o) => Math.max(o.firstDay, selected)))].sort(
    (a, b) => a - b,
  );
  const date = (day: number) => l10n.date(engine.fromDayNumber(day, settings.primary));
  return (
    <div className="agenda">
      <div className="section-head">
        <p>{l10n.text('agenda.from', { date: date(selected) })}</p>
        <button type="button" className="primary" onClick={() => createEvent(selected)}>
          <Plus size={18} aria-hidden="true" />
          {l10n.text('event.new')}
        </button>
      </div>
      {found.length === 0 && <p>{l10n.text('agenda.none')}</p>}
      {starts.map((day) => (
        <section key={day}>
          <h2>
            {l10n.weekday(engine.weekday(day))}
            {l10n.text('list.separator')}
            {date(day)}
          </h2>
          <EventList
            day={day}
            occurrences={found.filter((o) => Math.max(o.firstDay, selected) === day)}
          />
        </section>
      ))}
      <button type="button" className="agenda-more" onClick={() => setDays(days + PAGE)}>
        <ChevronDown size={18} aria-hidden="true" />
        {l10n.text('agenda.more')}
      </button>
    </div>
  );
}
