import { BadgeCheck, Search, X } from 'lucide-react';
import { useMemo, useRef } from 'react';
import { engine, eventCalendar } from '../calendar';
import { CardButton } from '../cards/CardButton';
import { CARD_OF } from '../cards/occasion-cards';
import { useApp } from '../context';
import { OccasionNote, OccasionTitle } from '../DateList';
import { inGroups, occasionFilter } from '../search';
import { OCCASION_GROUPS, type OccasionGroup } from '../settings';
import { to } from '../pages/addresses';

export interface OccasionSearch {
  readonly query: string;
  /** Empty: the groups chosen in the settings. */
  readonly groups: readonly OccasionGroup[];
  readonly officialOnly: boolean;
}
export const EMPTY_SEARCH: OccasionSearch = { query: '', groups: [], officialOnly: false };

/** All occasions of a year of the main calendar. */
export function OccasionsView(props: {
  /** Kept outside, so that it is still there after a look at one of the days. */
  search: OccasionSearch;
  onSearch: (search: OccasionSearch) => void;
}) {
  const { search, onSearch } = props;
  const { query, groups, officialOnly } = search;
  const { l10n, settings, selected, today, select, occasions } = useApp();
  const { primary } = settings;
  const filters = useRef<HTMLDivElement>(null);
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
  // Without a choice of groups, those hidden in the settings are left out, and the message says so.
  const nothing = groups.length > 0 ? 'occasions.noMatch' : 'occasions.notFound';
  const status = narrowed && l10n.text(count > 0 ? 'occasions.found' : nothing, { count });
  const toggle = (group: OccasionGroup) =>
    onSearch({
      ...search,
      groups: groups.includes(group) ? groups.filter((g) => g !== group) : [...groups, group],
    });
  const reset = () => {
    onSearch({ ...EMPTY_SEARCH, query });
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
          onChange={(e) => onSearch({ ...search, query: e.target.value })}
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
          onClick={() => onSearch({ ...search, officialOnly: !officialOnly })}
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
              {found.map((occurrence) => {
                const card = occurrence.day >= today && CARD_OF[occurrence.event.id];
                return (
                  <li
                    key={`${occurrence.day}-${occurrence.event.id}`}
                    data-past={occurrence.day < today || undefined}
                  >
                    <a href={to('day', l10n.locale)} onClick={() => select(occurrence.day)}>
                      <span>{l10n.dayAndMonth(engine.fromDayNumber(occurrence.day, primary))}</span>
                      <span>{l10n.weekday(engine.weekday(occurrence.day))}</span>
                    </a>
                    <div>
                      <OccasionTitle occurrence={occurrence} />
                    </div>
                    {card && (
                      <CardButton
                        start={{ occasion: card }}
                        title={occurrence.event.title[l10n.locale]}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
    </>
  );
}
