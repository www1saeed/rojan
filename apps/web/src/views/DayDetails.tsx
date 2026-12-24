import { engine } from '../calendar';
import { useApp } from '../context';
import { DateList, OccasionNote, OccasionTitle } from '../DateList';

export function DayDetails() {
  const { l10n, settings, selected, occasions } = useApp();
  const found = occasions(selected);
  return (
    <section className="panel" aria-label={l10n.text('day.selected')}>
      <h2>
        {l10n.weekday(engine.weekday(selected))}
        {settings.primary === 'gregorian' && settings.weekStart === 1 && (
          <span className="week-number">
            {l10n.text('day.week', { week: engine.isoWeek(selected).week })}
          </span>
        )}
      </h2>
      <DateList day={selected} />
      <h3>{l10n.text('view.occasions')}</h3>
      {found.length > 0 ? (
        <ul className="occasions">
          {found.map((occurrence) => (
            <li key={occurrence.event.id}>
              <OccasionTitle occurrence={occurrence} />
            </li>
          ))}
        </ul>
      ) : (
        <p>{l10n.text('day.none')}</p>
      )}
      <OccasionNote first={selected} last={selected} />
    </section>
  );
}
