import { Cake, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { go } from '../browser-state';
import { useApp } from '../context';
import { to } from '../pages/addresses';
import { PanelTitle } from '../PanelTitle';
import { groupsOf, isKnownGroup, KNOWN_GROUPS } from '../people/model';
import { TEXTS as PEOPLE_TEXTS } from '../people/texts';
import { useScience } from '../science/use-science';
import { OtherApp } from './OtherApp';
import { newPeople, type PeopleCopy } from './people-link';
import { TEXTS } from './texts';

/** The birthdays of a link. Nothing is stored before the user agrees. */
export function SharedPeople({ copy, address }: { copy: PeopleCopy; address: string }) {
  const { l10nFor, personal, change } = useApp();
  const { l10n, text } = useScience(TEXTS);
  const { text: peopleText } = useScience(PEOPLE_TEXTS);
  const { group = '', people } = copy;
  const [chosen, setChosen] = useState(group);
  const { events } = personal.data;
  const fresh = newPeople(people, events);
  const known = fresh.length === 0;
  const nameOf = (item: string) =>
    !item ? peopleText('group.none') : isKnownGroup(item) ? peopleText(`group.${item}`) : item;
  const groups = [
    '',
    ...new Set([...KNOWN_GROUPS, ...groupsOf(events), ...(group ? [group] : [])]),
  ];
  const show = () => go(to('birthdays', l10n.locale));
  const add = async () => {
    const put = fresh.map((event) => ({
      ...event,
      person: { ...event.person!, ...(chosen ? { group: chosen } : {}) },
    }));
    if (await change({ events: { put } }, text('peopleAdded', { count: put.length }))) show();
  };
  return (
    <>
      <section className="panel">
        <PanelTitle icon={Cake}>
          <bdi>{group ? nameOf(group) : peopleText('title')}</bdi>
        </PanelTitle>
        <ul className="shared-tasks">
          {people.map((event) => {
            const { calendar, anchor } = event.recurrence!;
            const own = l10nFor(calendar);
            const date = { ...anchor, calendar };
            const { kind, yearKnown } = event.person!;
            return (
              <li key={event.id}>
                <bdi>{event.title}</bdi>
                <p className="hint">
                  {kind === 'anniversary' && `${text('anniversary')}${l10n.text('list.separator')}`}
                  {yearKnown ? own.date(date) : own.dayAndMonth(date)}
                </p>
              </li>
            );
          })}
        </ul>
        <p className="hint">{text('peopleStranger')}</p>
        {!known && fresh.length < people.length && (
          <p>{text('peopleSome', { count: fresh.length })}</p>
        )}
        {known ? (
          <>
            <p role="status">{text('peopleKnown')}</p>
            <button type="button" className="primary" onClick={show}>
              <Cake size={18} aria-hidden="true" />
              {text('peopleShow')}
            </button>
          </>
        ) : (
          <>
            <label className="setting">
              {peopleText('group.label')}
              <select value={chosen} onChange={(e) => setChosen(e.target.value)}>
                {groups.map((item) => (
                  <option key={item} value={item}>
                    {nameOf(item)}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="primary"
              disabled={personal.status !== 'ready'}
              onClick={() => void add()}
            >
              <UserPlus size={18} aria-hidden="true" />
              {text('peopleAdd', { count: fresh.length })}
            </button>
          </>
        )}
      </section>
      {!known && <OtherApp address={address} />}
    </>
  );
}
