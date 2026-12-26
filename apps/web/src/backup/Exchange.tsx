import type { Choice, Comparison, Difference, PersonalEvent } from '@rojan/event-engine';
import { isoToDay } from '@rojan/event-engine';
import { clampDay, engine } from '../calendar';
import { useApp } from '../context';
import { named } from '../people/titles';
import { viewerZone } from '../settings';

/** Lets the user decide where the two devices know something different. */
export function Differences(props: {
  comparison: Comparison;
  choices: ReadonlyMap<string, Choice>;
  onChoose: (choices: ReadonlyMap<string, Choice>) => void;
}) {
  const { comparison, choices, onChoose } = props;
  const { l10n } = useApp();
  const { differences } = comparison;
  if (differences.length === 0) return <p className="hint">{l10n.text('exchange.device.same')}</p>;
  const all = (choice: Choice) => onChoose(new Map(differences.map(({ id }) => [id, choice])));
  return (
    <div className="differences">
      <h4>{l10n.text('exchange.device.different', { count: differences.length })}</h4>
      <p className="hint">{l10n.text('exchange.device.hint')}</p>
      {differences.length > 1 && (
        <p className="differences-all">
          <button type="button" onClick={() => onChoose(new Map())}>
            {l10n.text('exchange.device.later')}
          </button>
          <button type="button" onClick={() => all('mine')}>
            {l10n.text('exchange.device.allMine')}
          </button>
          <button type="button" onClick={() => all('theirs')}>
            {l10n.text('exchange.device.allTheirs')}
          </button>
        </p>
      )}
      <ul>
        {differences.map((difference) => (
          <li key={difference.id}>
            <OneDifference
              difference={difference}
              choice={choices.get(difference.id) ?? difference.later}
              onChoose={(choice) => onChoose(new Map(choices).set(difference.id, choice))}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function OneDifference(props: {
  difference: Difference;
  choice: Choice;
  onChoose: (choice: Choice) => void;
}) {
  const { difference, choice, onChoose } = props;
  const { l10n, settings } = useApp();
  const { id, mine, theirs, deletedAt } = difference;
  const title = named(l10n, (mine ?? theirs)!).title;
  const moment = new Intl.DateTimeFormat(l10n.locale === 'fa' ? 'fa-IR' : l10n.locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: viewerZone(settings),
  });
  const side = (option: Choice) => {
    const event = option === 'mine' ? mine : theirs;
    const other = option === 'mine' ? theirs : mine;
    const time = event?.updatedAt ?? deletedAt;
    return (
      <label>
        <input
          type="radio"
          name={`difference-${id}`}
          checked={choice === option}
          onChange={() => onChoose(option)}
        />
        <span>
          <strong>{l10n.text(`exchange.device.${option}`)}</strong>
          <EventFacts event={event} other={other} />
          {time && (
            <span className="hint">
              {l10n.text(event ? 'exchange.device.changedAt' : 'exchange.device.deletedAt', {
                time: moment.format(new Date(time)),
              })}
            </span>
          )}
        </span>
      </label>
    );
  };
  return (
    <fieldset>
      <legend>
        <bdi>{title}</bdi>
      </legend>
      {side('mine')}
      {side('theirs')}
    </fieldset>
  );
}

/** What the event is, and which other fields differ, so that the two sides can be told apart. */
function EventFacts(props: { event: PersonalEvent | undefined; other: PersonalEvent | undefined }) {
  const { event, other } = props;
  const { l10n, settings, category } = useApp();
  if (!event) return <span>{l10n.text('exchange.device.deleted')}</span>;
  const date = (iso: string) =>
    l10n.date(engine.fromDayNumber(clampDay(isoToDay(engine, iso)), settings.primary));
  const facts = [
    named(l10n, event).title,
    event.startDate === event.endDate
      ? date(event.startDate)
      : `${date(event.startDate)} – ${date(event.endDate)}`,
    event.time && l10n.number(`${event.time.start}–${event.time.end}`),
    event.location,
    other?.categoryId !== event.categoryId && category(event.categoryId)?.name,
    other?.description !== event.description && event.description?.slice(0, 200),
  ].filter(Boolean);
  const differs = (key: 'recurrence' | 'reminders' | 'person') =>
    other && JSON.stringify(other[key]) !== JSON.stringify(event[key]);
  const more = [
    differs('recurrence') && l10n.text('event.repeat'),
    differs('reminders') && l10n.text('reminders.title'),
    differs('person') && l10n.text('view.birthdays'),
  ].filter(Boolean);
  return (
    <>
      <span dir="auto">{facts.join(' · ')}</span>
      {more.length > 0 && (
        <span className="hint">
          {l10n.text('exchange.device.alsoDiffers', {
            fields: more.join(l10n.text('list.separator')),
          })}
        </span>
      )}
    </>
  );
}
