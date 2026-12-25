import { describe, expect, it } from 'vitest';
import {
  PRAYER_METHODS,
  prayerAngles,
  prayerTimes,
  type GregorianDay,
  type NightRule,
  type Place,
  type PrayerMethod,
} from '../src/index';
import { nearestCity, searchCities } from '../src/cities';

const iso = (text: string): GregorianDay => {
  const [year = 0, month = 0, day = 0] = text.split('-').map(Number);
  return { year, month, day };
};
const place = (latitude: number, longitude: number, zone: string): Place => ({
  latitude,
  longitude,
  zone,
});
const city = (name: string): Place => {
  const found = searchCities(name, 1)[0];
  if (!found) throw new Error(`No city ${name}`);
  return found;
};
const times = (
  date: string,
  where: Place,
  method: PrayerMethod = 'tehran',
  rule: NightRule = 'middle',
) => prayerTimes(iso(date), where, method, rule);
const clocks = (...args: Parameters<typeof times>) =>
  times(...args)
    .map(({ time }) => time)
    .join(' ');
const minutes = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3));

describe('prayer times', () => {
  // Tables of badesaba.ir and bahesab.ir, read on 2026-12-24. Their coordinates of a city are unknown.
  it.each([
    ['Tehran', '2026-12-22', '05:40 07:11 12:03 16:55 17:15 23:18'],
    ['Tehran', '2026-12-24', '05:41 07:12 12:04 16:56 17:16 23:19'],
    ['Tehran', '2027-01-20', '05:44 07:12 12:15 17:19 17:38 23:32'],
    ['Mashhad', '2026-12-24', '05:10 06:40 11:31 16:22 16:42 22:46'],
    ['Zahedan', '2026-12-24', '04:55 06:18 11:26 16:34 16:52 22:44'],
  ])('agrees with published tables: %s on %s', (name, date, published) => {
    const calculated = clocks(date, city(name)).split(' ');
    for (const [i, clock] of published.split(' ').entries()) {
      const difference = Math.abs(minutes(calculated[i] ?? '') - minutes(clock));
      expect(difference, `${calculated.join(' ')} / ${published}`).toBeLessThanOrEqual(1);
    }
  });

  it('tells the angles of a method', () => {
    expect(prayerAngles('tehran')).toEqual({ fajr: 17.7, maghrib: 4.5 });
    expect(prayerAngles('jafari')).toEqual({ fajr: 16, maghrib: 4 });
    expect(prayerAngles('muslim-world-league')).toEqual({ fajr: 18, isha: 17 });
    expect(prayerAngles('umm-al-qura')).toEqual({ fajr: 18.5, ishaInterval: 90 });
  });

  it('follows the clocks of the place', () => {
    const berlin = city('Berlin');
    const noon = (date: string) => times(date, berlin)[2]?.time;
    expect(noon('2027-03-27')).toMatch(/^12:/);
    expect(noon('2027-03-28')).toMatch(/^13:/);
  });

  it('stays on the wanted day on both sides of the date line', () => {
    for (const where of [
      place(-13.83, -171.77, 'Pacific/Apia'),
      place(1.87, -157.4, 'Pacific/Kiritimati'),
      place(-14.28, -170.7, 'Pacific/Pago_Pago'),
      place(-36.85, 174.76, 'Pacific/Auckland'),
    ]) {
      const noon = times('2026-12-24', where)[2];
      const day = new Intl.DateTimeFormat('en-CA', { timeZone: where.zone }).format(noon?.at);
      expect(`${where.zone} ${day}`).toBe(`${where.zone} 2026-12-24`);
    }
  });

  it('is in chronological order', () => {
    for (const name of ['Tehran', 'Berlin', 'Oslo', 'Jakarta', 'Sydney']) {
      for (const date of ['2026-12-21', '2027-03-20', '2027-06-21']) {
        for (const method of ['tehran', 'jafari', 'turkey', 'umm-al-qura'] as const) {
          const at = times(date, city(name), method).map((time) => time.at);
          expect(at, `${name} ${date} ${method}`).toHaveLength(6);
          expect(at).toEqual([...at].sort((a, b) => a - b));
        }
      }
    }
  });

  it('marks a time that comes from the rule for the night', () => {
    const limited = (date: string, name: string, rule: NightRule) =>
      times(date, city(name), 'muslim-world-league', rule)
        .filter((time) => time.limited)
        .map((time) => time.name);
    expect(limited('2027-06-21', 'Berlin', 'middle')).toEqual(['fajr', 'isha']);
    expect(limited('2026-12-21', 'Berlin', 'middle')).toEqual([]);
    expect(limited('2027-06-21', 'Berlin', 'angle')).toEqual(['fajr', 'isha']);
    expect(limited('2027-06-21', 'Tehran', 'middle')).toEqual([]);
  });

  it('uses the rule for the night only where nights are short, and shows it there', () => {
    expect(clocks('2027-06-21', city('Tehran'), 'tehran', 'seventh')).toBe(
      clocks('2027-06-21', city('Tehran')),
    );
    for (const method of PRAYER_METHODS) {
      const south = times('2027-06-21', place(44.99, 0, 'UTC'), method);
      expect(south.filter(({ limited }) => limited)).toEqual([]);
    }
  });

  it('does not limit Maghrib by the rule for the night', () => {
    const maghrib = (date: string, rule: NightRule) =>
      times(date, city('Stockholm'), 'tehran', rule)[4];
    for (const date of ['2027-06-01', '2027-06-21', '2027-07-11']) {
      expect(maghrib(date, 'seventh')).toEqual(maghrib(date, 'middle'));
      expect(maghrib(date, 'seventh')?.limited).toBe(false);
    }
    // So far north, the sun does not even go down as far as Maghrib needs.
    const far = times('2027-06-21', place(65, 25, 'Europe/Helsinki'));
    expect(far[4]).toMatchObject({ time: far[3]?.time, limited: true });
  });

  it('puts Isha two hours after Maghrib in Ramadan with the method of Mecca', () => {
    const wait = (date: string) => {
      const all = times(date, city('Mecca'), 'umm-al-qura');
      return (all[5]!.at - all[4]!.at) / 60_000;
    };
    // Ramadan 1448 begins on 8 February 2027 and ends on 8 March.
    expect(
      ['2027-02-07', '2027-02-08', '2027-02-20', '2027-03-08', '2027-03-09'].map(wait),
    ).toEqual([90, 120, 120, 120, 90]);
  });

  it('has no times where the sun does not rise or set', () => {
    const tromso = place(69.65, 18.96, 'Europe/Oslo');
    expect(times('2026-12-21', tromso)).toEqual([]);
    expect(times('2027-06-21', tromso)).toEqual([]);
    expect(times('2027-03-20', tromso)).toHaveLength(6);
  });
});

describe('cities', () => {
  const found = (text: string) => searchCities(text, 5).map(({ names }) => names.en);

  it('finds a city in each language and spelling', () => {
    expect(found('تهران')[0]).toBe('Tehran');
    expect(found('teheran')[0]).toBe('Tehran');
    expect(found('koln')[0]).toBe('Cologne');
    expect(found('Köln')[0]).toBe('Cologne');
    expect(found('نجف‌آباد')[0]).toBe('Najafabad');
    expect(found('كرمان')[0]).toBe('Kerman');
  });

  it.each([
    ['Bushehr', 'Bushehr'],
    ['Bushire', 'Bushehr'],
    ['Esfahan', 'Isfahan'],
    ['Shush', 'Shush'],
    ['Mashad', 'Mashhad'],
    ['Sabzevar', 'Sabzawar'],
  ])('finds %s', (text, name) => expect(found(text)[0]).toBe(name));

  it('puts names that begin with the text first', () => {
    expect(found('kerman')[0]).toBe('Kerman');
    expect(found('kerman')).toContain('Kermanshah');
    expect(found('  ')).toEqual([]);
  });

  it('has a valid zone and position for every city', () => {
    for (const { latitude, longitude, zone, names } of searchCities('a', 10_000)) {
      expect(() => new Intl.DateTimeFormat('en', { timeZone: zone }), names.en).not.toThrow();
      expect(Math.abs(latitude)).toBeLessThanOrEqual(90);
      expect(Math.abs(longitude)).toBeLessThanOrEqual(180);
    }
  });
});

describe('the city at a location', () => {
  const near = (latitude: number, longitude: number) =>
    nearestCity({ latitude, longitude })?.names.en;

  it('knows the parts of a large city that are far from its centre', () => {
    expect(near(35.7, 51.42)).toBe('Tehran');
    // Tehranpars and Tajrish.
    expect(near(35.73, 51.53)).toBe('Tehran');
    expect(near(35.8, 51.43)).toBe('Tehran');
    expect(near(50.96, 7.01)).toBe('Cologne');
  });

  it('prefers a town to the large city next to it', () => {
    expect(near(35.83, 50.96)).toBe('Karaj');
    expect(near(50.82, 6.9)).toBe('Brühl');
  });

  it('gives no name far from any city, and works at the date line', () => {
    expect(near(33.5, 55.5)).toBeUndefined();
    expect(near(0, -140)).toBeUndefined();
    expect(near(-18.14, 178.44 - 360)).toBe(near(-18.14, 178.44));
  });
});
