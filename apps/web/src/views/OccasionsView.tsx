import { BadgeCheck, Search, X } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { engine, eventCalendar } from '../calendar';
import { useApp } from '../context';
import { OccasionNote, OccasionTitle } from '../DateList';
import { inGroups, occasionFilter } from '../search';
import { OCCASION_GROUPS, type OccasionGroup } from '../settings';

/** All occasions of a year of the main calendar. */
export function OccasionsView() {
  const { l10n, settings, selected, today, select, occasions } = useApp();
  const { primary } = settings;
  const filters = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  /** Empty: the groups chosen in the settings. */
  const [groups, setGroups] = useState<readonly OccasionGroup[]>([]);
  const [officialOnly, setOfficialOnly] = useState(false);
  const matches = useMemo(() => occasionFilter(query), [query]);
  const { year } = engine.fromDayNumber(selected, primary);
  const months = Array.from({ length: 12 }, (_, i) => {
    const first = engine.toDayNumber({ calendar: primary, year, month: i + 1, day: 1 });
    const last = first + engine.monthLength(primary, year, i + 1) - 1;
    const inView =
      groups.length > 0
        ? eventCalendar.between(first, last).filter(({ event }) => inGroups(groups)(event))
        : occasions(first, last);
    const found = inView.filter(
      ({ event }) => matches(event) && (event.isOfficial || !officialOnly),
    );
    return { month: i + 1, first, last, found };
  });
  const count = months.reduce((sum, { found }) => sum + found.length, 0);
  const filtering = groups.length > 0 || officialOnly;
  const narrowed = filtering || query.trim() !== '';
  const nothing = filtering ? 'occasions.noMatch' : 'occasions.notFound';
  const status = narrowed && l10n.text(count > 0 ? 'occasions.found' : nothing, { count });
  const toggle = (group: OccasionGroup) =>
    setGroups(groups.includes(group) ? groups.filter((g) => g !== group) : [...groups, group]);
  const reset = () => {
    setGroups([]);
    setOfficialOnly(false);
    // The button disappears, so the focus would be lost.
    filters.current?.querySelector('button')?.focus();
  };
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
      <div
        ref={filters}
        className="filters"
        role="group"
        aria-label={l10n.text('occasions.filter')}
      >
        {OCCASION_GROUPS.map((group) => (
          <button
            key={group}
            type="button"
            aria-pressed={groups.includes(group)}
            onClick={() => toggle(group)}
          >
            {l10n.text(`occasions.${group}`)}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={officialOnly}
          onClick={() => setOfficialOnly(!officialOnly)}
        >
          <BadgeCheck size={16} aria-hidden="true" />
          {l10n.text('occasions.officialOnly')}
        </button>
        {filtering && (
          <button type="button" className="filters-reset" onClick={reset}>
            <X size={16} aria-hidden="true" />
            {l10n.text('occasions.resetFilter')}
          </button>
        )}
      </div>
      {/* Always present, so that screen readers announce the change. */}
      <p role="status" className={status ? 'hint' : 'visually-hidden'}>
        {status}
      </p>
      <OccasionNote
        first={months[0]!.first}
        last={months[11]!.last}
        shown={months.flatMap(({ found }) => found)}
      />
      {count === 0 && !narrowed && <p>{l10n.text('occasions.none')}</p>}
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
