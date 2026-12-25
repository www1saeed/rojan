import type { DayNumber } from '@rojan/calendar-core';
import { sunAt, sunOver } from '@rojan/calendar-core/astronomy';
import {
  PRAYER_METHODS,
  prayerAngles,
  prayerTimes,
  type NightRule,
  type Place,
  type PrayerMethod,
} from '@rojan/prayer-times';
import { engine } from '../../calendar';

const DAY_MS = 86_400_000;
const UNIX_EPOCH = 2440587.5;
const radians = (degrees: number) => (degrees * Math.PI) / 180;
const degrees = (value: number) => (value * 180) / Math.PI;

/** From south to north, so that short nights can be seen without choosing a place first. */
export const EXAMPLES: readonly Place[] = [
  ['Jakarta', 'جاکارتا', 'Jakarta', -6.215, 106.845, 'Asia/Jakarta'] as const,
  ['Mecca', 'مکه', 'Mekka', 21.427, 39.826, 'Asia/Riyadh'] as const,
  ['Tehran', 'تهران', 'Teheran', 35.694, 51.422, 'Asia/Tehran'] as const,
  ['Mashhad', 'مشهد', 'Maschhad', 36.298, 59.606, 'Asia/Tehran'] as const,
  ['Istanbul', 'استانبول', 'Istanbul', 41.014, 28.95, 'Europe/Istanbul'] as const,
  ['Berlin', 'برلین', 'Berlin', 52.524, 13.411, 'Europe/Berlin'] as const,
  ['Oslo', 'اسلو', 'Oslo', 59.913, 10.746, 'Europe/Oslo'] as const,
  ['Tromsø', 'ترومسو', 'Tromsø', 69.649, 18.955, 'Europe/Oslo'] as const,
].map(([en, fa, de, latitude, longitude, zone]) => ({
  names: { en, fa, de },
  latitude,
  longitude,
  zone,
}));
export const TEHRAN = EXAMPLES[2]!;

/** The moment at which a civil day begins at a place, in milliseconds since 1970. */
export function startOfDay(day: DayNumber, zone: string): number {
  const midnight = (day - 0.5 - UNIX_EPOCH) * DAY_MS;
  // The offset at noon is that of the greater part of a day on which the clocks change.
  const noon = midnight + DAY_MS / 2;
  const parts = new Intl.DateTimeFormat('en-u-ca-gregory-nu-latn', {
    timeZone: zone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
  }).formatToParts(noon);
  const get = (type: string) => Number(parts.find((part) => part.type === type)!.value);
  const wall = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'));
  return midnight - (wall - noon);
}

const sunAtMoment = (moment: number, { latitude, longitude }: Place) =>
  sunOver(latitude, longitude, moment / DAY_MS + UNIX_EPOCH);

export interface SunDay {
  /** Midnight in milliseconds since 1970. */
  readonly start: number;
  /** Altitude every ten minutes, from midnight to midnight. */
  readonly path: readonly { readonly minute: number; readonly altitude: number }[];
  /** When the sun is highest, in minutes of the day. */
  readonly noon: number;
  readonly highest: number;
}

export function sunDay(day: DayNumber, place: Place): SunDay {
  const start = startOfDay(day, place.zone);
  const altitudeAt = (minute: number) => sunAtMoment(start + minute * 60_000, place).altitude;
  // Four minutes for a degree.
  const guess = 720 - 4 * sunAtMoment(start + 720 * 60_000, place).hourAngle;
  const noon = guess - 4 * sunAtMoment(start + guess * 60_000, place).hourAngle;
  return {
    start,
    path: Array.from({ length: 145 }, (_, i) => ({ minute: i * 10, altitude: altitudeAt(i * 10) })),
    noon,
    highest: altitudeAt(noon),
  };
}

export const altitudeOf = (start: number, minute: number, place: Place): number =>
  sunAtMoment(start + minute * 60_000, place).altitude;

/** Length of a shadow, for a stick of length 1. Without the sun there is none. */
export const shadowOf = (altitude: number): number | undefined =>
  altitude > 0 ? 1 / Math.tan(radians(altitude)) : undefined;

/** The usual way to calculate dawn by hand. */
export function dawnBy(day: DayNumber, place: Place, noon: number, angle: number) {
  const start = startOfDay(day, place.zone);
  const { declination } = sunAtMoment(start + (noon - 360) * 60_000, place);
  const cosine =
    (Math.sin(radians(-angle)) -
      Math.sin(radians(place.latitude)) * Math.sin(radians(declination))) /
    (Math.cos(radians(place.latitude)) * Math.cos(radians(declination)));
  // Beyond 1, the sun never reaches this depth.
  if (Math.abs(cosine) > 1) return { declination };
  const hourAngle = degrees(Math.acos(cosine));
  return { declination, hourAngle, minute: Math.round(noon - 4 * hourAngle) };
}

export interface Comparison {
  readonly method: PrayerMethod;
  readonly angle: number;
  /** Minutes from dawn to sunrise, and from sunset to the last time of the evening. */
  readonly morning: number;
  readonly evening: number;
  readonly eveningName: 'maghrib' | 'isha';
  readonly limited: boolean;
}

/** The same day at the same place, by every method. */
export function compare(day: DayNumber, place: Place, rule: NightRule): Comparison[] {
  return PRAYER_METHODS.flatMap((method) => {
    const times = prayerTimes(engine.fromDayNumber(day, 'gregorian'), place, method, rule);
    const at = (name: string) => times.find((time) => time.name === name);
    const fajr = at('fajr');
    const sunrise = at('sunrise');
    const eveningName = at('isha') ? 'isha' : 'maghrib';
    const evening = at(eveningName);
    // With a time for Isha, Maghrib is at sunset.
    const sunset = at('sunset') ?? at('maghrib');
    if (!fajr || !sunrise || !evening || !sunset) return [];
    return {
      method,
      angle: prayerAngles(method).fajr,
      morning: Math.round((sunrise.at - fajr.at) / 60_000),
      evening: Math.round((evening.at - sunset.at) / 60_000),
      eveningName,
      limited: fajr.limited,
    };
  });
}

/** How far the sun goes down at night, for each day of a year. */
export function depths(first: DayNumber, length: number, latitude: number): number[] {
  return Array.from(
    { length },
    (_, i) => Math.abs(latitude + sunAt(first + i + 0.5).declination) - 90,
  );
}
