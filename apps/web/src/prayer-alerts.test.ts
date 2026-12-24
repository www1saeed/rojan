import { isoToDay } from '@rojan/event-engine';
import { describe, expect, it } from 'vitest';
import { engine } from './calendar';
import { ALERT_DAYS, alertPlan, withAlert } from './prayer-alerts';
import { defaultSettings, parseSettings, type Settings } from './settings';

const today = isoToDay(engine, '2026-12-24');
const now = Date.parse('2026-12-24T12:00Z');
const tehran = {
  names: { fa: 'تهران', en: 'Tehran', de: 'Teheran' },
  latitude: 35.694,
  longitude: 51.422,
  zone: 'Asia/Tehran',
};
const plan = (prayerAlerts: Settings['prayerAlerts'], more: Partial<Settings> = {}) =>
  alertPlan({ ...defaultSettings('en'), prayerPlace: tehran, prayerAlerts, ...more }, today, now)
    .alerts;

describe('alerts for prayer times', () => {
  it('plans nothing without a choice or without a place', () => {
    expect(plan({})).toEqual([]);
    const alerts = { fajr: { kind: 'alarm', before: 10 } } as const;
    expect(plan(alerts, { prayerPlace: null })).toEqual([]);
  });

  it('plans coming ones in order, with a notice before', () => {
    const alerts = plan({
      fajr: { kind: 'alarm', before: 0 },
      maghrib: { kind: 'azan', before: 15 },
    });
    // 12:00 in UTC is 15:30 in Tehran.
    expect(alerts.slice(0, 3)).toMatchObject([
      {
        at: Date.parse('2026-12-24T13:31Z'),
        // It says "in 15 minutes", so it is of no use after the prayer time.
        until: Date.parse('2026-12-24T13:46Z'),
        kind: 'notification',
        title: 'Maghrib 17:16',
        body: 'In 15 minutes, Tehran',
      },
      { at: Date.parse('2026-12-24T13:46Z'), kind: 'azan', title: 'Maghrib 17:16', body: 'Tehran' },
      { at: Date.parse('2026-12-25T02:12Z'), kind: 'alarm', title: 'Fajr 05:42', body: 'Tehran' },
    ]);
    expect(alerts.every(({ at }, i) => i === 0 || at >= alerts[i - 1]!.at)).toBe(true);
  });

  it('asks to open the app before the plan ends', () => {
    const alerts = plan({ dhuhr: { kind: 'notification', before: 0 } });
    expect(alerts).toHaveLength(ALERT_DAYS + 1);
    const call = alerts.findIndex(({ title }) => title === 'Please open Rojan');
    expect(alerts.length - 1 - call).toBe(3);
  });

  it('leaves out prayers that the method does not have', () => {
    expect(plan({ asr: { kind: 'alarm', before: 0 } })).toEqual([]);
    const isna = plan({ asr: { kind: 'alarm', before: 0 } }, { prayerMethod: 'north-america' });
    expect(isna.length).toBeGreaterThan(ALERT_DAYS - 1);
  });

  it('keeps only what is on, and only valid values', () => {
    const on = withAlert({}, 'fajr', { kind: 'alarm' });
    expect(on).toEqual({ fajr: { kind: 'alarm', before: 0 } });
    expect(withAlert(on, 'fajr', { kind: 'off' })).toEqual({});
    expect(withAlert(on, 'fajr', { kind: 'off', before: 5 })).toEqual({
      fajr: { kind: 'off', before: 5 },
    });
    const defaults = defaultSettings('en');
    const parsed = (prayerAlerts: unknown) =>
      parseSettings({ prayerAlerts }, defaults).prayerAlerts;
    expect(parsed(on)).toEqual(on);
    expect(parsed({ fajr: { kind: 'siren', before: 7 }, noon: on.fajr, isha: 'x' })).toEqual({});
    expect(parseSettings({}, { ...defaults, prayerAlerts: on }).prayerAlerts).toEqual(on);
  });
});
