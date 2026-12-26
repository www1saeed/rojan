import { isTimeZone } from '@rojan/event-engine';
import {
  NIGHT_RULE_NAMES,
  type NightRule,
  PRAYER_METHODS,
  PRAYER_NAMES,
  type Place,
  type PrayerMethod,
  type PrayerName,
} from '@rojan/prayer-times';
import {
  CALENDAR_KINDS,
  type CalendarKind,
  type DayNumber,
  type Weekday,
} from '@rojan/calendar-core';
import { EVENT_CATEGORIES, type CalendarEvent, type EventCategory } from '@rojan/calendar-data';
import { LOCALES, type DigitStyle, type Locale } from '@rojan/localization';
import { EMPTY_LIST, parseList, type NowruzList } from './nowruz/list';
import { EMPTY_PLAN, parsePlan, type RamadanPlan } from './ramadan/plan';
import { SHARE_SERVICES, type ShareService } from './share/services';
import { parseOrder, THEME_GROUPS, type ThemeGroup } from './themes/groups';

export const TIME_ZONES = ['system', 'Asia/Tehran'] as const;
export const DIGIT_STYLES: readonly DigitStyle[] = ['latin', 'persian'];
export const WEEK_STARTS: readonly Weekday[] = [6, 0, 1];

/** What can be shown or hidden. Holidays are a group of their own, so that they can stand alone. */
export type OccasionGroup = 'holiday' | EventCategory;
export const OCCASION_GROUPS: readonly OccasionGroup[] = ['holiday', ...EVENT_CATEGORIES];

export const occasionGroup = ({ isHoliday, category }: CalendarEvent): OccasionGroup =>
  isHoliday ? 'holiday' : category;

/** What happens at a prayer time. "azan" is an alarm with the recording that the user has chosen. */
export const ALERT_KINDS = ['off', 'notification', 'alarm', 'azan'] as const;
export type AlertKind = (typeof ALERT_KINDS)[number];
/** Minutes before a prayer time for a notice in advance; 0 is none. */
export const ALERT_MINUTES = [0, 5, 10, 15, 20, 30, 45, 60] as const;
/** For the days of fasting. Nobody wants to be woken by the azan before it is time. */
export const SAHAR_KINDS = ['off', 'notification', 'alarm'] as const;
export const SAHAR_MINUTES = [0, 10, 20, 30, 45, 60, 90] as const;
export const IFTAR_KINDS = ['off', 'notification', 'azan'] as const;
export interface SaharAlert {
  readonly kind: (typeof SAHAR_KINDS)[number];
  /** Minutes before the end of the meal. */
  readonly before: (typeof SAHAR_MINUTES)[number];
}
/** The two wordings of the recordings in the app for Android. */
export const AZANS = ['shia', 'sunni'] as const;
export interface PrayerAlert {
  readonly kind: AlertKind;
  readonly before: (typeof ALERT_MINUTES)[number];
}

/** Minutes before dawn at which many stop eating in Ramadan, to be on the safe side. */
export const IMSAK_MINUTES = [0, 5, 10, 15, 20] as const;
export type ImsakMinutes = (typeof IMSAK_MINUTES)[number];

export interface Settings {
  readonly locale: Locale;
  readonly primary: CalendarKind;
  /** Calendars shown next to the main one. */
  readonly secondary: readonly CalendarKind[];
  readonly digits: DigitStyle;
  readonly weekStart: Weekday;
  readonly timeZone: (typeof TIME_ZONES)[number];
  readonly occasions: readonly OccasionGroup[];
  /** The home screen can be seen by others, so events are shown there only on request. */
  readonly widgetEvent: boolean;
  /** Needs a place. */
  readonly widgetPrayer: boolean;
  /** Where the prayer times are for; without a place, they are not shown. */
  readonly prayerPlace: Place | null;
  readonly prayerMethod: PrayerMethod;
  readonly nightRule: NightRule;
  /** Without an entry, nothing happens. */
  readonly prayerAlerts: Readonly<Partial<Record<PrayerName, PrayerAlert>>>;
  /** The notice about Nowruz that was hidden last, such as "1406-countdown". */
  readonly nowruzHidden: string;
  /** The checklist before Nowruz. */
  readonly nowruzList: NowruzList;
  /** IDs of the events whose days are counted down on the start page. */
  readonly countdowns: readonly string[];
  /** Kinds of days with a theme on the start page: the first one decides if there are several. */
  readonly themeOrder: readonly ThemeGroup[];
  readonly themesOff: readonly ThemeGroup[];
  /** Whether all days of mourning have the theme, and not only those that are public holidays. */
  readonly themeAllMourning: boolean;
  /** Whether a theme also changes the colors of the page. */
  readonly themeColors: boolean;
  /** The day whose theme was hidden. */
  readonly themeHidden: DayNumber | null;
  /** Minutes before dawn at which the fast begins on the page about Ramadan. */
  readonly imsak: ImsakMinutes;
  /** Whether the start page leads to the page about Ramadan. */
  readonly ramadan: boolean;
  readonly ramadanPlan: RamadanPlan;
  /** Days of fasting to be made up that are not in the diary, for example from long ago. */
  readonly fastsOwed: number;
  /** Only in Ramadan. */
  readonly saharAlert: SaharAlert;
  readonly iftarAlert: (typeof IFTAR_KINDS)[number];
  /** Which azan the app plays if the user has chosen no file. */
  readonly azan: (typeof AZANS)[number];
  /** Services offered for sharing; null until the user chooses. */
  readonly shareWith: readonly ShareService[] | null;
  /** Whether the notice about the app for the home screen was hidden. */
  readonly installHidden: boolean;
}

/** What is usual in a language. It can be changed independently. */
function languageSettings(locale: Locale) {
  const persian = locale === 'fa';
  return {
    locale,
    primary: persian ? 'solar-hijri' : 'gregorian',
    digits: persian ? 'persian' : 'latin',
    weekStart: persian ? 6 : 1,
  } as const satisfies Partial<Settings>;
}

/** Another language with what is usual there, except for values the user has chosen differently. */
export function switchLanguage(settings: Settings, locale: Locale): Partial<Settings> {
  const before = languageSettings(settings.locale);
  const after = languageSettings(locale);
  return {
    locale,
    ...(settings.primary === before.primary ? { primary: after.primary } : {}),
    ...(settings.digits === before.digits ? { digits: after.digits } : {}),
    ...(settings.weekStart === before.weekStart ? { weekStart: after.weekStart } : {}),
  };
}

export function defaultSettings(locale: Locale = LOCALES[0]!): Settings {
  return {
    ...languageSettings(locale),
    secondary: CALENDAR_KINDS,
    timeZone: 'system',
    // There are many of these, and few of them matter to everyone.
    occasions: OCCASION_GROUPS.filter(
      (group) =>
        !(['international', 'christian', 'professional'] as OccasionGroup[]).includes(group),
    ),
    widgetEvent: false,
    widgetPrayer: false,
    prayerPlace: null,
    prayerMethod: 'tehran',
    nightRule: 'middle',
    prayerAlerts: {},
    nowruzHidden: '',
    nowruzList: EMPTY_LIST,
    countdowns: [],
    themeOrder: THEME_GROUPS,
    themesOff: [],
    themeAllMourning: false,
    themeColors: true,
    themeHidden: null,
    imsak: 0,
    ramadan: false,
    ramadanPlan: EMPTY_PLAN,
    fastsOwed: 0,
    saharAlert: { kind: 'off', before: 45 },
    iftarAlert: 'off',
    azan: 'shia',
    shareWith: null,
    installHidden: false,
  };
}

/** Up to 0.4, the two categories of holidays were chosen instead. */
function occasionsBefore05(categories: unknown, fallback: readonly OccasionGroup[]) {
  if (!Array.isArray(categories)) return fallback;
  return fallback.filter((group) =>
    group === 'national' || group === 'religious'
      ? categories.includes(group)
      : categories.length > 0,
  );
}

function parseNames(value: unknown): Place['names'] {
  const { fa, en, de } = (value ?? {}) as Record<string, unknown>;
  const complete = typeof fa === 'string' && typeof en === 'string' && typeof de === 'string';
  return complete ? { fa, en, de } : undefined;
}

function parsePlace(value: unknown): Place | null {
  if (typeof value !== 'object' || value === null) return null;
  const { names, near, latitude, longitude, zone } = value as Record<string, unknown>;
  const within = (number: unknown, limit: number): number is number =>
    typeof number === 'number' && Math.abs(number) <= limit;
  if (!within(latitude, 90) || !within(longitude, 180)) return null;
  if (typeof zone !== 'string' || !isTimeZone(zone)) return null;
  const named = parseNames(names);
  const found = near === null ? null : parseNames(near);
  return {
    ...(named ? { names: named } : found !== undefined && { near: found }),
    latitude,
    longitude,
    zone,
  };
}

function parseSahar(value: unknown): SaharAlert {
  const { kind, before } = (value ?? {}) as Partial<SaharAlert>;
  return {
    kind: SAHAR_KINDS.find((known) => known === kind) ?? 'off',
    before: SAHAR_MINUTES.find((minutes) => minutes === before) ?? 45,
  };
}

function parseAlerts(value: unknown): Settings['prayerAlerts'] {
  if (typeof value !== 'object' || value === null) return {};
  const alerts: Partial<Record<PrayerName, PrayerAlert>> = {};
  for (const name of PRAYER_NAMES) {
    const stored = (value as Record<string, Partial<PrayerAlert> | null | undefined>)[name];
    const kind = ALERT_KINDS.find((kind) => kind === stored?.kind) ?? 'off';
    const before = ALERT_MINUTES.find((minutes) => minutes === stored?.before) ?? 0;
    if (kind !== 'off' || before > 0) alerts[name] = { kind, before };
  }
  return alerts;
}

/** More than a hundred years of Ramadan. */
export const MOST_OWED = 3000;
export const isOwed = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) <= MOST_OWED;

/** Accepts stored data of any shape and replaces everything invalid with the default. */
export function parseSettings(value: unknown, defaults: Settings): Settings {
  const stored = (typeof value === 'object' && value !== null ? value : {}) as Record<
    string,
    unknown
  >;
  const one = <T>(key: keyof Settings, allowed: readonly T[], fallback: T): T =>
    allowed.includes(stored[key] as T) ? (stored[key] as T) : fallback;
  const many = <T>(key: keyof Settings, allowed: readonly T[], fallback: readonly T[]) => {
    const list = stored[key];
    return Array.isArray(list) ? allowed.filter((item) => list.includes(item)) : fallback;
  };
  return {
    locale: one('locale', LOCALES, defaults.locale),
    primary: one('primary', CALENDAR_KINDS, defaults.primary),
    secondary: many('secondary', CALENDAR_KINDS, defaults.secondary),
    digits: one('digits', DIGIT_STYLES, defaults.digits),
    weekStart: one('weekStart', WEEK_STARTS, defaults.weekStart),
    timeZone: one('timeZone', TIME_ZONES, defaults.timeZone),
    occasions: many(
      'occasions',
      OCCASION_GROUPS,
      occasionsBefore05(stored['categories'], defaults.occasions),
    ),
    widgetEvent: one('widgetEvent', [true, false], defaults.widgetEvent),
    widgetPrayer: one('widgetPrayer', [true, false], defaults.widgetPrayer),
    prayerPlace: 'prayerPlace' in stored ? parsePlace(stored['prayerPlace']) : defaults.prayerPlace,
    prayerMethod: one('prayerMethod', PRAYER_METHODS, defaults.prayerMethod),
    nightRule: one('nightRule', NIGHT_RULE_NAMES, defaults.nightRule),
    prayerAlerts:
      'prayerAlerts' in stored ? parseAlerts(stored['prayerAlerts']) : defaults.prayerAlerts,
    nowruzHidden:
      typeof stored['nowruzHidden'] === 'string' && stored['nowruzHidden'].length < 30
        ? stored['nowruzHidden']
        : defaults.nowruzHidden,
    nowruzList: 'nowruzList' in stored ? parseList(stored['nowruzList']) : defaults.nowruzList,
    countdowns: Array.isArray(stored['countdowns'])
      ? stored['countdowns'].filter((id): id is string => typeof id === 'string').slice(-100)
      : defaults.countdowns,
    themeOrder: 'themeOrder' in stored ? parseOrder(stored['themeOrder']) : defaults.themeOrder,
    themesOff: many('themesOff', THEME_GROUPS, defaults.themesOff),
    themeAllMourning: one('themeAllMourning', [true, false], defaults.themeAllMourning),
    themeColors: one('themeColors', [true, false], defaults.themeColors),
    themeHidden:
      typeof stored['themeHidden'] === 'number' ? stored['themeHidden'] : defaults.themeHidden,
    imsak: one('imsak', IMSAK_MINUTES, defaults.imsak),
    ramadan: one('ramadan', [true, false], defaults.ramadan),
    ramadanPlan: 'ramadanPlan' in stored ? parsePlan(stored['ramadanPlan']) : defaults.ramadanPlan,
    fastsOwed: isOwed(stored['fastsOwed']) ? stored['fastsOwed'] : defaults.fastsOwed,
    saharAlert: 'saharAlert' in stored ? parseSahar(stored['saharAlert']) : defaults.saharAlert,
    iftarAlert: one('iftarAlert', IFTAR_KINDS, defaults.iftarAlert),
    azan: one('azan', AZANS, defaults.azan),
    shareWith: Array.isArray(stored['shareWith'])
      ? many('shareWith', SHARE_SERVICES, [])
      : defaults.shareWith,
    installHidden: one('installHidden', [true, false], defaults.installHidden),
  };
}

/**
 * In Persian, Gregorian dates next to a solar or lunar main calendar have Latin digits, so that the
 * numbers are easier to tell apart.
 */
export const digitsFor = (settings: Settings, calendar: CalendarKind): DigitStyle =>
  settings.locale === 'fa' && calendar === 'gregorian' && settings.primary !== 'gregorian'
    ? 'latin'
    : settings.digits;

export const viewerZone = ({ timeZone }: Settings): string =>
  timeZone === 'system' ? Intl.DateTimeFormat().resolvedOptions().timeZone : timeZone;

/** The location of the device stays there. A chosen city tells no more than other settings. */
export function settingsForBackup(settings: Settings): Partial<Settings> {
  const { prayerPlace, ...rest } = settings;
  return prayerPlace && !prayerPlace.names ? rest : settings;
}

export interface SettingsRepository {
  load(defaults: Settings): Settings;
  /** Returns whether the settings were stored. */
  save(settings: Settings): boolean;
}

/**
 * Settings are read synchronously before the first render, so that language and text direction do
 * not flicker. Personal events will use IndexedDB instead.
 */
export function createLocalSettingsRepository(
  storage: () => Pick<Storage, 'getItem' | 'setItem'>,
  key = 'rojan.settings',
): SettingsRepository {
  return {
    load(defaults) {
      try {
        return parseSettings(JSON.parse(storage().getItem(key) ?? 'null'), defaults);
      } catch {
        return defaults;
      }
    },
    save(settings) {
      try {
        storage().setItem(key, JSON.stringify(settings));
        return true;
      } catch {
        return false;
      }
    },
  };
}

/** The stored settings, or for a new visitor what is usual in the language of the address. */
export function firstSettings(
  storage: () => Pick<Storage, 'getItem' | 'setItem'>,
  asked: Locale | undefined,
): Settings {
  const repository = createLocalSettingsRepository(storage);
  const settings = repository.load(defaultSettings(asked));
  // Otherwise, the calendar would be Persian again on the next visit of the start page.
  if (asked) repository.save(settings);
  return settings;
}
