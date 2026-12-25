import type { DayNumber } from '@rojan/calendar-core';
import { prayerTimes } from '@rojan/prayer-times';
import { useMinute } from './browser-state';
import { engine } from './calendar';
import { placeName } from './place-name';
import { useApp } from './context';
import { to } from './pages/addresses';

/** Shown only after the user has chosen a place. */
export function PrayerTimes({ day }: { day: DayNumber }) {
  const { l10n, settings, today } = useApp();
  const now = useMinute();
  const { prayerPlace: place, prayerMethod, nightRule } = settings;
  if (!place) return null;
  const times = prayerTimes(engine.fromDayNumber(day, 'gregorian'), place, prayerMethod, nightRule);
  const next = day === today ? times.find(({ at }) => at > now) : undefined;
  return (
    <section className="prayer" aria-labelledby="prayer-title">
      <h3 id="prayer-title">
        {l10n.text('prayer.title')}
        <bdi>{placeName(place, l10n)}</bdi>
      </h3>
      {times.length > 0 ? (
        <dl>
          {times.map((time) => (
            <div key={time.name} className={time === next ? 'next' : undefined}>
              <dt>
                {l10n.text(`prayer.${time.name}`)}
                {time === next && (
                  <span className="visually-hidden"> ({l10n.text('prayer.next')})</span>
                )}
              </dt>
              <dd>
                {l10n.number(time.time)}
                {time.limited && '*'}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="empty">{l10n.text('prayer.none')}</p>
      )}
      <p className="hint">
        {l10n.text('prayer.calculated')}
        {times.some(({ limited }) => limited) && ` * ${l10n.text('prayer.limited')}`}{' '}
        <a href={to('science/sun', l10n.locale)}>{l10n.text('science.link')}</a>
      </p>
    </section>
  );
}
