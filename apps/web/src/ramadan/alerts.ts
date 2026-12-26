import type { DayNumber } from '@rojan/calendar-core';
import { createLocalizer } from '@rojan/localization';
import { isSelectable } from '../calendar';
import { placeName } from '../place-name';
import type { PlannedAlert } from '../prayer-alerts';
import type { Settings } from '../settings';
import { fastingDays, ramadanAt } from './model';

const MINUTE = 60_000;
const LATE = 30 * MINUTE;
/** Not the numbers of prayer times, so that one does not replace the other. */
const SAHAR = 3;
const IFTAR = 4;

/** Reminders of the days of fasting: before the end of Sahar, and at Iftar. */
export function fastingAlerts(settings: Settings, today: DayNumber): readonly PlannedAlert[] {
  const { prayerPlace: place, prayerMethod: method, nightRule: rule, imsak } = settings;
  const { saharAlert, iftarAlert, locale, digits } = settings;
  if (!place || (saharAlert.kind === 'off' && iftarAlert === 'off')) return [];
  const l10n = createLocalizer(locale, digits);
  const where = placeName(place, l10n);
  const clocks = new Intl.DateTimeFormat('en-GB', {
    timeZone: place.zone,
    hour: '2-digit',
    minute: '2-digit',
  });
  const clock = (at: number) => l10n.number(clocks.format(at));
  // Until Iftar of the last day, the place may be a day behind.
  const days = fastingDays(ramadanAt(today - 1), { place, method, rule, imsak });
  return days.flatMap(({ day, sahar, iftar }) => {
    if (sahar === undefined || iftar === undefined || !isSelectable(day)) return [];
    const alerts: PlannedAlert[] = [];
    if (saharAlert.kind !== 'off') {
      const { kind, before } = saharAlert;
      alerts.push({
        id: SAHAR,
        at: sahar - before * MINUTE,
        // Afterwards it is too late to eat.
        until: before > 0 ? sahar : sahar + MINUTE,
        kind,
        title: l10n.text('fasting.sahar', { time: clock(sahar) }),
        body:
          before > 0 ? l10n.text('prayer.alert.soon', { minutes: before, place: where }) : where,
      });
    }
    if (iftarAlert !== 'off') {
      const title = l10n.text('fasting.iftar', { time: clock(iftar) });
      alerts.push({
        id: IFTAR,
        at: iftar,
        until: iftar + LATE,
        kind: iftarAlert,
        title,
        body: where,
      });
    }
    return alerts;
  });
}
