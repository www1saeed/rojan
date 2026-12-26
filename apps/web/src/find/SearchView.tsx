import { platform } from '@platform';
import { CALENDAR_KINDS, type DayNumber } from '@rojan/calendar-core';
import { Search } from 'lucide-react';
import { useDeferredValue, useMemo, useState, type ReactNode } from 'react';
import { useZone } from '../browser-state';
import { clampDay, engine } from '../calendar';
import { useApp } from '../context';
import { OccasionTitle } from '../DateList';
import { searchEvents } from '../event-search';
import { to } from '../pages/addresses';
import { titleOf } from '../people/titles';
import { useScience } from '../science/use-science';
import { dayOf } from '../tasks/model';
import { findDay, findOccasions, findPages, findTasks } from './find';
import { TEXTS } from './texts';
import './find.css';

const FIRST = 6;
/** More of them are no help. */
const MOST = 100;
const EXAMPLES = ['example1', 'example2', 'example3'] as const;

/** Still there after a look at one of the results, until the app is closed. */
let lastQuery = '';

/** One search for everything. */
export default function SearchView() {
  const { text } = useScience(TEXTS);
  const [query, setQuery] = useState(lastQuery);
  // Typing goes on while everything is searched.
  const searched = useDeferredValue(query.trim());
  const change = (next: string) => {
    lastQuery = next;
    setQuery(next);
  };
  return (
    <article className="find">
      <h1>{text('title')}</h1>
      <label className="search">
        <Search size={18} aria-hidden="true" />
        <input
          type="search"
          dir="auto"
          autoFocus
          autoComplete="off"
          enterKeyHint="search"
          maxLength={200}
          value={query}
          placeholder={text('label')}
          aria-label={text('label')}
          onChange={(e) => change(e.target.value)}
        />
      </label>
      {searched ? (
        <Results key={searched} query={searched} />
      ) : (
        <>
          <p>{text('lead')}</p>
          <div className="card-actions" role="group" aria-label={text('examples')}>
            <span className="hint">{text('examples')}</span>
            {EXAMPLES.map((key) => (
              <button key={key} type="button" onClick={() => change(text(key))}>
                {text(key)}
              </button>
            ))}
          </div>
        </>
      )}
    </article>
  );
}

function Results({ query }: { query: string }) {
  const { l10n, settings, personal, today, openEvent, openTask } = useApp();
  const { text } = useScience(TEXTS);
  const zone = useZone(settings);
  const { events, categories, tasks, lists } = personal.data;
  const { locale } = l10n;
  const day = useMemo(() => findDay(query, settings, today), [query, settings, today]);
  const own = useMemo(() => {
    const names = new Map(categories.map(({ id, name }) => [id, name]));
    return searchEvents(events, (id) => names.get(id ?? ''), query, today, zone);
  }, [events, categories, query, today, zone]);
  const occasions = useMemo(() => findOccasions(query, today, locale), [query, today, locale]);
  const pages = useMemo(() => findPages(query, locale, Boolean(platform.install)), [query, locale]);
  const todo = findTasks(query, tasks, lists);
  const found = [...own.coming, ...own.past];
  const count =
    (day === undefined ? 0 : 1) + found.length + todo.length + occasions.length + pages.length;
  const date = (of: DayNumber) => l10n.date(engine.fromDayNumber(clampDay(of), settings.primary));

  return (
    <>
      <p role="status" className="hint">
        {count > 0 ? text('found', { count }) : text('none')}
      </p>
      {day !== undefined && <DayResult day={day} />}
      <Group title={text('events')}>
        {found.map((occurrence, i) => (
          <li key={occurrence.event.id}>
            <button type="button" onClick={() => openEvent(occurrence)}>
              <bdi>{titleOf(l10n, occurrence)}</bdi>
              <small>
                {date(occurrence.firstDay)}
                {i >= own.coming.length && <span className="chip">{text('over')}</span>}
              </small>
            </button>
          </li>
        ))}
      </Group>
      {platform.deviceCalendars && <p className="hint">{l10n.text('agenda.search.device')}</p>}
      <Group title={text('tasks')}>
        {todo.map((task) => (
          <li key={task.id}>
            <button type="button" onClick={() => openTask(task)}>
              <bdi>{task.title}</bdi>
              <small>
                {task.due && date(dayOf(task)!)}
                {task.doneAt && <span className="chip">{text('done')}</span>}
              </small>
            </button>
          </li>
        ))}
      </Group>
      <Group title={text('occasions')}>
        {occasions.map((occurrence) => (
          <li key={occurrence.event.id}>
            <DayLink day={occurrence.day}>
              <span>
                <OccasionTitle occurrence={occurrence} />
              </span>
              <small>
                {l10n.weekday(engine.weekday(occurrence.day))}
                {l10n.text('list.separator')}
                {date(occurrence.day)}
              </small>
            </DayLink>
          </li>
        ))}
      </Group>
      <Group title={text('pages')}>
        {pages.map(({ target, title, about }) => (
          <li key={target}>
            <a href={to(target, locale)}>
              <span>{l10n.number(title)}</span>
              {about && <small>{l10n.number(about)}</small>}
            </a>
          </li>
        ))}
      </Group>
    </>
  );
}

function DayLink({ day, children }: { day: DayNumber; children: ReactNode }) {
  const { l10n, select } = useApp();
  return (
    <a href={to('day', l10n.locale)} onClick={() => select(day)}>
      {children}
    </a>
  );
}

function DayResult({ day }: { day: DayNumber }) {
  const { l10n, l10nFor, settings } = useApp();
  const { text } = useScience(TEXTS);
  const others = CALENDAR_KINDS.filter((calendar) => calendar !== settings.primary);
  return (
    <Group title={text('day')}>
      {[
        <li key={day}>
          <DayLink day={day}>
            <strong>
              {l10n.weekday(engine.weekday(day))}
              {l10n.text('list.separator')}
              {l10n.date(engine.fromDayNumber(day, settings.primary))}
            </strong>
            <small>
              {others.map((calendar) => (
                <span key={calendar} data-calendar={calendar}>
                  {l10nFor(calendar).date(engine.fromDayNumber(day, calendar))}
                </span>
              ))}
            </small>
          </DayLink>
        </li>,
      ]}
    </Group>
  );
}

/** Nothing at all without an entry. */
function Group({ title, children }: { title: string; children: readonly ReactNode[] }) {
  const { text } = useScience(TEXTS);
  const [all, setAll] = useState(false);
  if (children.length === 0) return null;
  const shown = children.slice(0, all ? MOST : FIRST);
  return (
    <section className="panel">
      <h2>{title}</h2>
      <ul>{shown}</ul>
      {!all && children.length > FIRST && (
        <button type="button" onClick={() => setAll(true)}>
          {text('more', { count: Math.min(children.length, MOST) })}
        </button>
      )}
    </section>
  );
}
