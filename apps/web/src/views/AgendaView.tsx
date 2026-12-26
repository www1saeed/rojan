import { platform } from '@platform';
import { ChevronDown, Plus, Search } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { clampDay, engine } from '../calendar';
import { useApp, usePersonalEvents } from '../context';
import { searchEvents } from '../event-search';
import { QuickEntry } from '../quick/QuickEntry';
import { EventList } from '../EventList';
import { useZone } from '../browser-state';

const PAGE = 90;
/** More of them are no help. */
const MOST_FOUND = 100;

/** The user's events from the selected day on, or those that match a search. */
export function AgendaView() {
  const { l10n, personal } = useApp();
  const [query, setQuery] = useState('');
  // Typing goes on while many events are searched.
  const searched = useDeferredValue(query);
  return (
    <div className="agenda">
      {personal.data.events.length > 0 && (
        <label className="search">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            value={query}
            placeholder={l10n.text('agenda.search')}
            aria-label={l10n.text('agenda.search')}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      )}
      {searched.trim() ? <Found query={searched} /> : <Coming />}
    </div>
  );
}

function Found({ query }: { query: string }) {
  const { l10n, settings, personal, today } = useApp();
  const zone = useZone(settings);
  const { events, categories } = personal.data;
  const { coming, past } = useMemo(() => {
    const names = new Map(categories.map(({ id, name }) => [id, name]));
    return searchEvents(events, (id) => names.get(id ?? ''), query, today, zone);
  }, [events, categories, query, today, zone]);
  const found = [...coming, ...past];
  return (
    <>
      <p role="status" className="hint">
        {found.length > MOST_FOUND
          ? l10n.text('agenda.search.first', { count: found.length, shown: MOST_FOUND })
          : l10n.text(found.length > 0 ? 'occasions.found' : 'agenda.search.none', {
              count: found.length,
            })}
      </p>
      {platform.deviceCalendars && <p className="hint">{l10n.text('agenda.search.device')}</p>}
      {found.slice(0, MOST_FOUND).map((occurrence, index) => (
        <section key={occurrence.event.id}>
          <h2>
            {l10n.date(engine.fromDayNumber(clampDay(occurrence.firstDay), settings.primary))}
            {index >= coming.length && (
              <span className="chip">{l10n.text('agenda.search.past')}</span>
            )}
          </h2>
          <EventList day={occurrence.firstDay} occurrences={[occurrence]} />
        </section>
      ))}
    </>
  );
}

function Coming() {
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
    <>
      <div className="section-head">
        <p>{l10n.text('agenda.from', { date: date(selected) })}</p>
        <button type="button" className="primary" onClick={() => createEvent(selected)}>
          <Plus size={18} aria-hidden="true" />
          {l10n.text('event.new')}
        </button>
      </div>
      <QuickEntry />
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
    </>
  );
}
