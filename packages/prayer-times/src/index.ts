import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  HighLatitudeRule,
  PolarCircleResolution,
  PrayerTimes,
} from 'adhan';

/** Where the times are for. */
export interface Place {
  /** Absent for the location of the device. */
  readonly names?: { readonly fa: string; readonly en: string; readonly de: string };
  /** For the location of the device: the city there, or null if none is close. Absent until looked up. */
  readonly near?: Place['names'] | null;
  readonly latitude: number;
  readonly longitude: number;
  /** IANA name; the times are wall-clock times in this zone. */
  readonly zone: string;
}

// Angles of the sun below the horizon, as published by the institutions.
const METHODS = {
  /** Institute of Geophysics, University of Tehran: used in Iran. */
  tehran: { shia: true, create: () => CalculationMethod.Tehran() },
  /** Leva Institute, Qom. */
  jafari: { shia: true, create: () => new CalculationParameters(null, 16, 14, 0, 4) },
  'muslim-world-league': { shia: false, create: () => CalculationMethod.MuslimWorldLeague() },
  turkey: { shia: false, create: () => CalculationMethod.Turkey() },
  'umm-al-qura': { shia: false, create: () => CalculationMethod.UmmAlQura() },
  egypt: { shia: false, create: () => CalculationMethod.Egyptian() },
  karachi: { shia: false, create: () => CalculationMethod.Karachi() },
  'north-america': { shia: false, create: () => CalculationMethod.NorthAmerica() },
} as const;
export type PrayerMethod = keyof typeof METHODS;
export const PRAYER_METHODS = Object.keys(METHODS) as readonly PrayerMethod[];

/**
 * In summer, the sun does not go down far enough in the north, so there is no dawn in the sense of
 * the method. These are the usual ways to set a limit for it, as a part of the night.
 */
const NIGHT_RULES = {
  middle: HighLatitudeRule.MiddleOfTheNight,
  seventh: HighLatitudeRule.SeventhOfTheNight,
  angle: HighLatitudeRule.TwilightAngle,
} as const;
export type NightRule = keyof typeof NIGHT_RULES;
export const NIGHT_RULE_NAMES = Object.keys(NIGHT_RULES) as readonly NightRule[];

/** Nearer to the equator, dawn never needs a limit, and the rule is not used. */
export const nightRuleMatters = ({ latitude }: Pick<Place, 'latitude'>): boolean =>
  Math.abs(latitude) >= 45;

const SHIA = ['fajr', 'sunrise', 'dhuhr', 'sunset', 'maghrib', 'midnight'] as const;
const SUNNI = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export type PrayerName = (typeof SHIA)[number] | (typeof SUNNI)[number];
export const PRAYER_NAMES: readonly PrayerName[] = [...new Set([...SHIA, ...SUNNI])];
/** Those that a method has. */
export const prayerNames = (method: PrayerMethod): readonly PrayerName[] =>
  METHODS[method].shia ? SHIA : SUNNI;

export interface PrayerAngles {
  /** Degrees of the sun below the horizon at dawn. */
  readonly fajr: number;
  /** The same for the evening, if the method does not use the sunset or a fixed time. */
  readonly maghrib?: number;
  readonly isha?: number;
  /** Minutes from sunset to Isha. */
  readonly ishaInterval?: number;
}

/** What the institution of a method has published. */
export function prayerAngles(method: PrayerMethod): PrayerAngles {
  const { shia, create } = METHODS[method];
  const { fajrAngle: fajr, maghribAngle, ishaAngle, ishaInterval } = create();
  if (shia) return { fajr, maghrib: maghribAngle };
  return ishaInterval > 0 ? { fajr, ishaInterval } : { fajr, isha: ishaAngle };
}

export interface PrayerTime {
  readonly name: PrayerName;
  /** Milliseconds since 1970, a full minute. */
  readonly at: number;
  /** "HH:MM" on the clocks of the place. */
  readonly time: string;
  /** Set by the rule for the night, not by the position of the sun. */
  readonly limited: boolean;
}

export interface GregorianDay {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

/** In chronological order. Empty where the sun does not rise or does not set on that day. */
export function prayerTimes(
  day: GregorianDay,
  place: Place,
  method: PrayerMethod,
  chosenRule: NightRule,
): readonly PrayerTime[] {
  const { shia } = METHODS[method];
  const rule = nightRuleMatters(place) ? chosenRule : 'middle';
  const calculate = (offset: number, nightRule: NightRule) => {
    const parameters = METHODS[method].create();
    // In Ramadan, Isha is two hours after sunset instead of one and a half.
    if (method === 'umm-al-qura' && isRamadan(day)) parameters.adjustments.isha = 30;
    parameters.highLatitudeRule = NIGHT_RULES[nightRule];
    // Times of another latitude would look exact without being so.
    parameters.polarCircleResolution = PolarCircleResolution.Unresolved;
    return new PrayerTimes(
      new Coordinates(place.latitude, place.longitude),
      // The library reads the date in the zone of the device; noon is on the same day everywhere.
      new Date(day.year, day.month - 1, day.day + offset, 12),
      parameters,
    );
  };

  // Some islands have the date of the other side of the date line.
  const wanted = Date.UTC(day.year, day.month - 1, day.day);
  const noon = calculate(0, rule).dhuhr.getTime();
  const shift = Math.round((wanted - dateIn(noon, place.zone)) / 86_400_000);

  const today = calculate(shift, rule);
  const tomorrow = calculate(shift + 1, rule);
  const night = tomorrow.fajr.getTime() - today.sunset.getTime();
  // The middle of the night is the widest limit: whatever is inside it comes from the sun.
  const widest = calculate(shift, 'middle');
  const half = (tomorrow.sunrise.getTime() - today.sunset.getTime()) / 2 - 60_000;
  const times: Record<PrayerName, number> = {
    fajr: today.fajr.getTime(),
    sunrise: today.sunrise.getTime(),
    dhuhr: today.dhuhr.getTime(),
    asr: today.asr.getTime(),
    sunset: today.sunset.getTime(),
    // The rule is for dawn and Isha. Otherwise, the library would replace this one by the sunset.
    maghrib: (shia ? widest : today).maghrib.getTime(),
    isha: today.isha.getTime(),
    midnight: Math.round((today.sunset.getTime() + night / 2) / 60_000) * 60_000,
  };
  const names = prayerNames(method);
  if (names.some((name) => Number.isNaN(times[name]))) return [];
  return names.map((name) => ({
    name,
    at: times[name],
    time: clock(times[name], place.zone),
    limited:
      (name === 'maghrib' && shia && times.maghrib === times.sunset) ||
      (name === 'fajr' &&
        (times.fajr !== widest.fajr.getTime() || times.sunrise - times.fajr >= half)) ||
      (name === 'isha' &&
        (times.isha !== widest.isha.getTime() || times.isha - times.sunset >= half)),
  }));
}

/** By the calendar of the same name as the method. */
const ummAlQura = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
  timeZone: 'UTC',
  month: 'numeric',
});
const isRamadan = ({ year, month, day }: GregorianDay): boolean =>
  ummAlQura.resolvedOptions().calendar === 'islamic-umalqura' &&
  ummAlQura.format(Date.UTC(year, month - 1, day)) === '9';

const formats = new Map<string, Intl.DateTimeFormat>();
function parts(instant: number, zone: string): (type: string) => string {
  let format = formats.get(zone);
  if (!format) {
    format = new Intl.DateTimeFormat('en-u-ca-gregory-nu-latn', {
      timeZone: zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    formats.set(zone, format);
  }
  const found = format.formatToParts(instant);
  return (type) => found.find((part) => part.type === type)?.value ?? '';
}
const clock = (instant: number, zone: string): string => {
  const part = parts(instant, zone);
  return `${part('hour')}:${part('minute')}`;
};
const dateIn = (instant: number, zone: string): number => {
  const part = parts(instant, zone);
  return Date.UTC(Number(part('year')), Number(part('month')) - 1, Number(part('day')));
};
