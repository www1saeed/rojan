import { isoToDay } from '@rojan/event-engine';
import { describe, expect, it } from 'vitest';
import { engine } from '../calendar';
import { alertPlan } from '../prayer-alerts';
import { defaultSettings, parseSettings, type Settings } from '../settings';
import { fastingAlerts } from './alerts';
import { ramadanAt } from './model';

const today = isoToDay(engine, '2026-12-26');
const now = Date.parse('2026-12-26T12:00Z');
const tehran = {
  names: { fa: 'تهران', en: 'Tehran', de: 'Teheran' },
  latitude: 35.694,
  longitude: 51.422,
  zone: 'Asia/Tehran',
};
const settings = (more: Partial<Settings>): Settings => ({
  ...defaultSettings('en'),
  prayerPlace: tehran,
  ...more,
});
const both = { saharAlert: { kind: 'alarm', before: 45 }, iftarAlert: 'azan' } as const;

describe('reminders in Ramadan', () => {
  it('come only on the days of fasting, and not without a place', () => {
    const { length } = ramadanAt(today);
    const alerts = fastingAlerts(settings(both), today);
    expect(alerts).toHaveLength(2 * length);
    expect(alerts.every(({ at }) => at > now)).toBe(true);
    expect(new Set(alerts.map(({ kind }) => kind))).toEqual(new Set(['alarm', 'azan']));
    expect(alerts[0]!.title).toMatch(/^Sahar ends at 0\d:\d\d$/);
    expect(alerts[0]!.body).toBe('In 45 minutes, Tehran');
    expect(alerts[0]!.until - alerts[0]!.at).toBe(45 * 60_000);
    expect(alerts[1]!.title).toMatch(/^Iftar, 1[78]:\d\d$/);
    expect(fastingAlerts(settings({ ...both, prayerPlace: null }), today)).toEqual([]);
    expect(fastingAlerts(settings({}), today)).toEqual([]);
  });

  it('begin earlier with a margin before dawn', () => {
    const [plain] = fastingAlerts(settings(both), today);
    const [early] = fastingAlerts(settings({ ...both, imsak: 10 }), today);
    expect(plain!.at - early!.at).toBe(10 * 60_000);
  });

  it('are planned from far away, without a last call', () => {
    const { alerts } = alertPlan(settings(both), today - 200, now - 200 * 86_400_000);
    expect(alerts.length).toBeGreaterThan(50);
    expect(alerts.some(({ title }) => title === 'Please open Rojan')).toBe(false);
  });

  it('do not ring twice at Maghrib', () => {
    const at = (alerts: readonly { at: number }[]) => alerts.map((alert) => alert.at);
    const plan = (kind: 'notification' | 'azan', iftarAlert: 'notification' | 'azan') =>
      alertPlan(
        settings({ iftarAlert, prayerAlerts: { maghrib: { kind, before: 0 } } }),
        ramadanAt(today).first,
        now,
      ).alerts;
    for (const kind of ['notification', 'azan'] as const) {
      for (const iftar of ['notification', 'azan'] as const) {
        const alerts = plan(kind, iftar);
        expect(new Set(at(alerts)).size).toBe(alerts.length);
        const loud = kind === 'azan' || iftar === 'azan';
        expect(alerts.slice(1, 20).every((a) => (a.kind === 'azan') === loud)).toBe(true);
        expect(alerts.some(({ title }) => title.startsWith('Iftar'))).toBe(
          !(kind === 'azan' && iftar === 'notification'),
        );
      }
    }
  });

  it('survive in the settings, and broken ones do not', () => {
    const stored = settings(both);
    expect(parseSettings(JSON.parse(JSON.stringify(stored)), defaultSettings())).toEqual(stored);
    const broken = parseSettings(
      { ...stored, saharAlert: { kind: 'azan', before: 7 }, iftarAlert: 'alarm' },
      defaultSettings('en'),
    );
    expect(broken.saharAlert).toEqual({ kind: 'off', before: 45 });
    expect(broken.iftarAlert).toBe('off');
  });
});
