import type { EventOccurrence } from '@rojan/calendar-data';
import { usePopup } from './context';
import { occasionGroup } from './settings';
import { DateList } from './DateList';
import { engine, eventCalendar, holidaysAfter } from './days';

const isUncertain = ({ dateStatus }: EventOccurrence): boolean =>
  dateStatus !== undefined && dateStatus !== 'official';

export function Today() {
  const { l10n, l10nFor, settings, today } = usePopup();
  const occasions = eventCalendar
    .on(today)
    .filter(({ event }) => settings.occasions.includes(occasionGroup(event)));
  const holidays = holidaysAfter(today, 4);
  const listed = [...occasions, ...holidays.flatMap(({ occurrences }) => occurrences)];
  const { firstYear, lastYear } = eventCalendar.supportedRange;
  const complete = [today, ...holidays.map(({ day }) => day)].every(eventCalendar.covers);
  const title = (occurrence: EventOccurrence) =>
    occurrence.event.title[l10n.locale] + (isUncertain(occurrence) ? '*' : '');

  return (
    <>
      <h1>{l10n.weekday(engine.weekday(today))}</h1>
      <DateList day={today} />

      <h2>{l10n.text('extension.today')}</h2>
      {occasions.length === 0 ? (
        <p className="hint">{l10n.text('day.none')}</p>
      ) : (
        <ul className="occasions">
          {occasions.map((occurrence) => (
            <li key={occurrence.event.id} data-holiday={occurrence.event.isHoliday || undefined}>
              {title(occurrence)}
            </li>
          ))}
        </ul>
      )}

      {holidays.length > 0 && (
        <>
          <h2>{l10n.text('extension.upcoming')}</h2>
          <ul className="upcoming">
            {holidays.map(({ day, occurrences }) => (
              <li key={day}>
                <span className="when">
                  <time>
                    {l10nFor(settings.primary).dayAndMonth(
                      engine.fromDayNumber(day, settings.primary),
                    )}
                  </time>
                  <span className="hint">
                    {day === today + 1
                      ? l10n.text('extension.tomorrow')
                      : l10n.text('extension.inDays', { count: day - today })}
                  </span>
                </span>
                <span>{occurrences.map(title).join(l10n.locale === 'fa' ? '؛ ' : '; ')}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {!complete && (
        <p className="hint">
          {l10n.text('occasions.uncovered', { first: firstYear, last: lastYear })}
        </p>
      )}
      {listed.some(isUncertain) && <p className="hint">* {l10n.text('occasions.uncertain')}</p>}
      {listed.some(({ expected }) => expected) && (
        <p className="hint">{l10n.text('occasions.expected.hint')}</p>
      )}
    </>
  );
}
