import { CALENDAR_KINDS } from '@rojan/calendar-core';
import { firstDayOf, MAX_GROUP } from '@rojan/event-engine';
import { Cake, CalendarHeart, Gift, Pencil, PartyPopper, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { engine } from '../calendar';
import { useApp } from '../context';
import { openCards } from '../cards/handover';
import { PanelTitle } from '../PanelTitle';
import { useScience } from '../science/use-science';
import './birthdays.css';
import {
  ageOn,
  entriesOf,
  groupsOf,
  isKnownGroup,
  numbersOf,
  peopleOf,
  roundDays,
  type Entry,
  type GroupNumbers,
} from './model';
import { linkToPeople } from '../share/people-link';
import { ShareButton } from '../share/ShareButton';
import { TEXTS as SHARE_TEXTS } from '../share/texts';
import { ShareEvent } from '../share/ShareEvent';
import { PersonDialog } from './PersonDialog';
import { groupNamed, TEXTS } from './texts';

const ALL = '';
/** Names of another direction must not change the order of the words around them. */
const isolate = (name: string) => `\u2068${name}\u2069`;

/** Birthdays and anniversaries, the next one first, and what the ages of a group add up to. */
export default function BirthdaysView() {
  const { personal, today, settings } = useApp();
  const { l10n, text } = useScience(TEXTS);
  const { text: shareText } = useScience(SHARE_TEXTS);
  const { events } = personal.data;
  const [chosen, setChosen] = useState(ALL);
  const [adding, setAdding] = useState(false);
  const groups = groupsOf(events);
  // The last one of a group can be gone.
  const group = groups.includes(chosen) ? chosen : ALL;
  const entries = entriesOf(events, today).filter((entry) => !group || entry.group === group);
  const numbers = numbersOf(
    peopleOf(
      entries.map(({ event }) => event),
      today,
    ),
    today,
    settings.primary,
  );
  const nameOf = (item: string) => (isKnownGroup(item) ? text(`group.${item}`) : item);
  return (
    <div className="birthdays">
      <header>
        <h1 className="page-title">{text('title')}</h1>
        <p>{text('lead')}</p>
        <button type="button" className="primary" onClick={() => setAdding(true)}>
          <UserPlus size={18} aria-hidden="true" />
          {text('add')}
        </button>
      </header>
      {groups.length > 0 && (
        <div className="birthday-groups" role="group" aria-label={text('group.label')}>
          {[ALL, ...groups].map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={item === group}
              onClick={() => setChosen(item)}
            >
              <bdi>{item === ALL ? text('group.all') : nameOf(item)}</bdi>
            </button>
          ))}
          {group && !isKnownGroup(group) && (
            <RenameGroup key={group} group={group} onRenamed={setChosen} />
          )}
        </div>
      )}
      {personal.status === 'ready' && entries.length === 0 && (
        <p className="empty">
          <Cake size={40} aria-hidden="true" />
          {text('empty')}
        </p>
      )}
      {entries.length > 1 && (
        <ShareButton
          title={group ? nameOf(group) : text('title')}
          label={text('shareAll', { count: entries.length })}
          content={() => {
            const people = entries.map(({ event }) => event);
            const { url, left } = linkToPeople(
              { people, ...(group ? { group } : {}) },
              l10n.locale,
            );
            return {
              url,
              hint: shareText('hintPeople'),
              ...(left > 0
                ? { note: shareText(group ? 'leftInGroup' : 'leftPeople', { count: left }) }
                : {}),
            };
          }}
        />
      )}
      <ul className="birthday-list">
        {entries.map((entry) => (
          <Card key={entry.event.id} entry={entry} />
        ))}
      </ul>
      {numbers && numbers.people.length > 1 && <Together numbers={numbers} />}
      {adding && <PersonDialog {...(group ? { group } : {})} onClose={() => setAdding(false)} />}
    </div>
  );
}

function RenameGroup(props: { group: string; onRenamed: (group: string) => void }) {
  const { group, onRenamed } = props;
  const { personal, change } = useApp();
  const { text } = useScience(TEXTS);
  const [name, setName] = useState<string>();
  if (name === undefined) {
    return (
      <button type="button" className="quiet" onClick={() => setName(group)}>
        <Pencil size={16} aria-hidden="true" />
        {text('group.rename')}
      </button>
    );
  }
  const save = async () => {
    const next = groupNamed(name);
    if (!next || next === group) return setName(undefined);
    const updatedAt = new Date().toISOString();
    const put = personal.data.events
      .filter(({ person }) => person?.group === group)
      .map((event) => ({ ...event, person: { ...event.person!, group: next }, updatedAt }));
    if (await change({ events: { put } }, text('group.renamed'))) onRenamed(next);
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <input
        autoFocus
        dir="auto"
        aria-label={text('group.rename')}
        value={name}
        maxLength={MAX_GROUP}
        onChange={(e) => setName(e.target.value)}
      />
      <button type="submit">{text('save')}</button>
    </form>
  );
}

function Card({ entry: { event, group, next } }: { entry: Entry }) {
  const { l10n, l10nFor, settings, today, openEvent } = useApp();
  const { text, gregorian } = useScience(TEXTS);
  const { calendar } = event.recurrence!;
  const { kind, yearKnown } = event.person!;
  const birth = firstDayOf(engine, event);
  const days = next ? next.firstDay - today : undefined;
  const other = settings.primary === calendar ? undefined : settings.primary;
  const alive = kind === 'birthday' && yearKnown && birth <= today;
  const thousand = roundDays(birth, today);
  return (
    <li className="panel" data-today={days === 0 || undefined}>
      <div className="birthday-when">
        {days !== undefined && (
          <strong>
            {days === 0 ? text('today') : days === 1 ? text('tomorrow') : text('in', { days })}
          </strong>
        )}
        {next && <span>{l10n.weekday(engine.weekday(next.firstDay))}</span>}
      </div>
      <div>
        <h2>
          <bdi>{event.title}</bdi>
        </h2>
        <p>
          {next && (
            <span data-calendar={calendar}>
              {l10nFor(calendar).dayAndMonth(engine.fromDayNumber(next.firstDay, calendar))}
            </span>
          )}
          {next && other && (
            <span data-calendar={other}>
              {l10nFor(other).dayAndMonth(engine.fromDayNumber(next.firstDay, other))}
            </span>
          )}
          {yearKnown && next && next.step > 0 && (
            <b>{text(kind === 'birthday' ? 'turns' : 'years', { age: next.step })}</b>
          )}
          {group && (
            <span className="chip">
              <bdi>{isKnownGroup(group) ? text(`group.${group}`) : group}</bdi>
            </span>
          )}
        </p>
        {event.description && (
          <p className="hint" dir="auto">
            {event.description}
          </p>
        )}
        {alive && (
          <details>
            <summary>{text('more', { name: isolate(event.title) })}</summary>
            <ul>
              <li>{text('born', { weekday: l10n.weekday(engine.weekday(birth)) })}</li>
              <li>
                {text('lived', { days: today - birth })}.{' '}
                {text('thousand', { date: gregorian(thousand.day), days: thousand.days })}
              </li>
              <li>
                {text('ages')}:{' '}
                {CALENDAR_KINDS.map((item) => (
                  <span key={item} data-calendar={item}>
                    {l10n.text(`calendar.${item}`)} {l10n.number(ageOn(birth, today, item))}
                  </span>
                ))}
              </li>
            </ul>
          </details>
        )}
      </div>
      <button
        type="button"
        className="quiet"
        aria-label={`${text('card')}: ${event.title}`}
        data-tip={text('card')}
        onClick={() =>
          openCards(
            {
              occasion: kind,
              name: event.title,
              ...(yearKnown && next && next.step > 0 ? { years: next.step } : {}),
            },
            l10n.locale,
          )
        }
      >
        <Gift size={18} aria-hidden="true" />
      </button>
      <ShareEvent
        event={event}
        className="quiet"
        label={`${text('share')}: ${event.title}`}
        iconOnly
      />
      {next && (
        <button
          type="button"
          className="quiet"
          aria-label={`${text('edit')}: ${event.title}`}
          onClick={() => openEvent(next)}
        >
          <Pencil size={18} aria-hidden="true" />
        </button>
      )}
    </li>
  );
}

function Together({ numbers }: { numbers: GroupNumbers }) {
  const { l10nFor, settings, today } = useApp();
  const { l10n, text, decimal } = useScience(TEXTS);
  const { people, total, average, oldest, youngest, days, back, round, twice, month, shared } =
    numbers;
  const date = (day: number) =>
    l10nFor(settings.primary).date(engine.fromDayNumber(day, settings.primary));
  const names = (list: readonly string[]) => list.map(isolate).join(l10n.text('list.separator'));
  const age = (birth: number) => l10n.number(ageOn(birth, today, settings.primary));
  return (
    <section className="panel together">
      <PanelTitle icon={PartyPopper}>{text('fun')}</PanelTitle>
      <p className="hint">{text('fun.lead', { count: people.length })}</p>
      <dl>
        <div>
          <dt>{text('total')}</dt>
          <dd>{l10n.number(total)}</dd>
        </div>
        <div>
          <dt>{text('average')}</dt>
          <dd>{decimal(average, 1)}</dd>
        </div>
        <div>
          <dt>
            {text('oldest')}: <bdi>{oldest.name}</bdi>
          </dt>
          <dd>{age(oldest.birth)}</dd>
        </div>
        <div>
          <dt>
            {text('youngest')}: <bdi>{youngest.name}</bdi>
          </dt>
          <dd>{age(youngest.birth)}</dd>
        </div>
      </dl>
      <ul>
        {back && (
          <li>
            {text('back', { year: l10nFor('gregorian').number(back.year) })}{' '}
            {back.before && text(`past.${back.before}`)}
          </li>
        )}
        {round && (
          <li>
            {text('round', {
              date: date(round.day),
              name: isolate(round.name),
              total: round.total,
            })}
          </li>
        )}
        {twice && (
          <li>
            {text('twice', {
              older: isolate(twice.older),
              younger: isolate(twice.younger),
              date: date(twice.day),
            })}
          </li>
        )}
        {days > 0 && (
          <li>
            {text('between', {
              oldest: isolate(oldest.name),
              youngest: isolate(youngest.name),
              days,
            })}
          </li>
        )}
        {month && (
          <li>
            {text('month', {
              month: l10n.monthName(settings.primary, month.month),
              names: names(month.names),
            })}
          </li>
        )}
        {shared.map((found) => (
          <li key={found.join()}>
            <CalendarHeart size={16} aria-hidden="true" /> {text('shared', { names: names(found) })}
          </li>
        ))}
      </ul>
    </section>
  );
}
