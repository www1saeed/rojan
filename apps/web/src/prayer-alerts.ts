import type { DayNumber } from '@rojan/calendar-core';
import { createLocalizer } from '@rojan/localization';
import { prayerTimes, type PrayerName } from '@rojan/prayer-times';
import { placeName } from './place-name';
import { clampDay, engine } from './calendar';
import { fastingAlerts } from './ramadan/alerts';
import { ALERT_KINDS, type AlertKind, type Settings } from './settings';

/** After that long without the app, no more alerts are planned; a last one asks to open it. */
export const ALERT_DAYS = 60;
const LAST_CALL = 3;
const MINUTE = 60_000;
const LATE = 30 * MINUTE;
const PRAYER = 1;
const LAST = 2;

/** One alert with finished texts, so that times and languages are calculated only once. */
export interface PlannedAlert {
  /** One with the same number replaces the one before it. */
  readonly id: number;
  /** Milliseconds since 1970. */
  readonly at: number;
  /** Later than this, for example after the device was off, it is not shown. */
  readonly until: number;
  readonly kind: Exclude<AlertKind, 'off'>;
  readonly title: string;
  readonly body: string;
}

/** See PrayerAlerts.java. */
export interface AlertPlan {
  /** Name of the notifications in the settings of Android. */
  readonly channel: string;
  readonly alarmChannel: string;
  /** The buttons of an alarm. */
  readonly stop: string;
  readonly later: string;
  /** The recording, unless the user has a file. */
  readonly azan: Settings['azan'];
  /** In chronological order. */
  readonly alerts: readonly PlannedAlert[];
}

export function alertPlan(settings: Settings, today: DayNumber, now: number): AlertPlan {
  const { prayerPlace: place, prayerMethod, nightRule, prayerAlerts, locale, digits } = settings;
  const l10n = createLocalizer(locale, digits);
  const texts = {
    channel: l10n.text('prayer.title'),
    alarmChannel: l10n.text('prayer.alarm.channel'),
    stop: l10n.text('prayer.alarm.stop'),
    later: l10n.text('prayer.alarm.later'),
    azan: settings.azan,
  };
  const alerts: PlannedAlert[] = [];
  // These are few and are planned until the end of Ramadan, however far away it is.
  const fasting = fastingAlerts(settings, today).filter(({ at }) => at > now);
  if (!place || Object.keys(prayerAlerts).length === 0) return { ...texts, alerts: fasting };
  const where = placeName(place, l10n);
  // The place can be a day ahead or behind.
  for (let day = clampDay(today - 1); day <= clampDay(today + ALERT_DAYS); day += 1) {
    const date = engine.fromDayNumber(day, 'gregorian');
    for (const { name, at, time } of prayerTimes(date, place, prayerMethod, nightRule)) {
      const { kind = 'off', before = 0 } = prayerAlerts[name] ?? {};
      const title = l10n.text('prayer.alert.title', {
        name: l10n.text(`prayer.${name}`),
        time: l10n.number(time),
      });
      if (before > 0) {
        const body = l10n.text('prayer.alert.soon', { minutes: before, place: where });
        const notice = { id: PRAYER, kind: 'notification', title, body } as const;
        alerts.push({ ...notice, at: at - before * MINUTE, until: at });
      }
      if (kind !== 'off') {
        alerts.push({ id: PRAYER, at, until: at + LATE, kind, title, body: where });
      }
    }
  }
  const coming = alerts.filter(({ at }) => at > now).sort((a, b) => a.at - b.at);
  const last = coming.at(-1);
  if (last) {
    const title = l10n.text('prayer.alert.last');
    const body = l10n.text('prayer.alert.last.hint', { days: LAST_CALL });
    const at = last.at - LAST_CALL * 24 * 60 * MINUTE + MINUTE;
    if (at > now) {
      coming.push({ id: LAST, at, until: last.until, kind: 'notification', title, body });
    }
  }
  return { ...texts, alerts: together(coming, fasting) };
}

/** Iftar is at the moment of Maghrib, and one alert is enough. The louder one stays. */
function together(
  prayers: readonly PlannedAlert[],
  fasting: readonly PlannedAlert[],
): readonly PlannedAlert[] {
  const loudness = ({ kind }: PlannedAlert) => ALERT_KINDS.indexOf(kind);
  const covered = (alert: PlannedAlert, others: ReadonlyMap<number, PlannedAlert>, by: number) => {
    const other = others.get(alert.at);
    return other !== undefined && loudness(other) >= loudness(alert) + by;
  };
  const byTime = (alerts: readonly PlannedAlert[]) => new Map(alerts.map((a) => [a.at, a]));
  const [prayerAt, fastingAt] = [byTime(prayers), byTime(fasting)];
  return [
    ...prayers.filter((alert) => !covered(alert, fastingAt, 0)),
    ...fasting.filter((alert) => !covered(alert, prayerAt, 1)),
  ].sort((a, b) => a.at - b.at);
}

/** The user's choice for one prayer changed; what is off is not kept. */
export function withAlert(
  alerts: Settings['prayerAlerts'],
  name: PrayerName,
  change: Partial<NonNullable<Settings['prayerAlerts'][PrayerName]>>,
): Settings['prayerAlerts'] {
  const { [name]: old = { kind: 'off', before: 0 } as const, ...others } = alerts;
  const next = { ...old, ...change };
  return next.kind === 'off' && next.before === 0 ? others : { ...others, [name]: next };
}
