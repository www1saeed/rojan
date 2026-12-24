import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { engine } from '../calendar';
import { useApp } from '../context';
import { OccasionNote, OccasionTitle } from '../DateList';
import { occasionFilter } from '../search';

/** All occasions of a year of the main calendar. */
export function OccasionsView() {
  const { l10n, settings, selected, today, select, occasions } = useApp();
  const { primary } = settings;
  const [query, setQuery] = useState('');
  const matches = useMemo(() => occasionFilter(query), [query]);
  const { year } = engine.fromDayNumber(selected, primary);
  const months = Array.from({ length: 12 }, (_, i) => {
    const first = engine.toDayNumber({ calendar: primary, year, month: i + 1, day: 1 });
    const last = first + engine.monthLength(primary, year, i + 1) - 1;
    const found = occasions(first, last).filter(({ event }) => matches(event));
    return { month: i + 1, first, last, found };
  });
  const count = months.reduce((sum, { found }) => sum + found.length, 0);
  const searching = query.trim() !== '';
  return (
    <>
      <label className="search">
        <Search size={18} aria-hidden="true" />
        <input
          type="search"
          value={query}
          placeholder={l10n.text('occasions.search')}
          aria-label={l10n.text('occasions.search')}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <p role="status" className={searching && count > 0 ? 'hint' : 'visually-hidden'}>
        {searching && count > 0 && l10n.text('occasions.found', { count })}
      </p>
      <OccasionNote first={months[0]!.first} last={months[11]!.last} />
      {count === 0 && (
        <p role="status">{l10n.text(searching ? 'occasions.notFound' : 'occasions.none')}</p>
      )}
      {months
        .filter(({ found }) => found.length > 0)
        .map(({ month, found }) => (
          <section key={month} className="occasion-month">
            <h2>{l10n.monthName(primary, month)}</h2>
            <ul>
              {found.map((occurrence) => (
                <li
                  key={`${occurrence.day}-${occurrence.event.id}`}
                  data-past={occurrence.day < today || undefined}
                >
                  <a href="#day" onClick={() => select(occurrence.day)}>
                    <span>{l10n.dayAndMonth(engine.fromDayNumber(occurrence.day, primary))}</span>
                    <span>{l10n.weekday(engine.weekday(occurrence.day))}</span>
                  </a>
                  <div>
                    <OccasionTitle occurrence={occurrence} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
    </>
  );
}
