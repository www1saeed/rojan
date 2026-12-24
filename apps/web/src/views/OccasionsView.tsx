import { engine } from '../calendar';
import { useApp } from '../context';
import { OccasionNote, OccasionTitle } from '../DateList';

/** All occasions of a year of the main calendar. */
export function OccasionsView() {
  const { l10n, settings, selected, today, select, occasions } = useApp();
  const { primary } = settings;
  const { year } = engine.fromDayNumber(selected, primary);
  const months = Array.from({ length: 12 }, (_, i) => {
    const first = engine.toDayNumber({ calendar: primary, year, month: i + 1, day: 1 });
    const last = first + engine.monthLength(primary, year, i + 1) - 1;
    return { month: i + 1, first, last, found: occasions(first, last) };
  });
  const isEmpty = months.every(({ found }) => found.length === 0);
  return (
    <>
      <OccasionNote first={months[0]!.first} last={months[11]!.last} />
      {isEmpty && <p>{l10n.text('occasions.none')}</p>}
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
