import { LOCALES, type Locale } from '@rojan/localization';
import { CHAPTERS as HISTORY } from '../history/chapters';
import { CHAPTERS as SCIENCE } from '../science/chapters';

export const VIEWS = [
  'year',
  'month',
  'week',
  'day',
  'agenda',
  'occasions',
  'converter',
  'settings',
  'about',
  'science',
  'history',
  'nowruz',
  'ramadan',
  'install',
  'calendar',
  'subscribe',
  'print',
  'birthdays',
  'age',
  'cards',
  'event',
  'tasks',
  'search',
] as const;
export type View = (typeof VIEWS)[number];

/** Views that say the same to everyone. On the website, each has an address in every language. */
const PUBLIC = [
  'occasions',
  'converter',
  'about',
  'science',
  'history',
  'nowruz',
  'ramadan',
  'install',
  'calendar',
  'subscribe',
  'age',
  // Not in the list of pages: it only shows what a link holds.
  'event',
] as const satisfies View[];
type PublicView = (typeof PUBLIC)[number];
/** A view, or one of its chapters, such as "history/easter". */
export type Target = View | `${'science' | 'history' | 'calendar' | 'print'}/${string}`;

const isPublic = (view: string | undefined): view is PublicView =>
  (PUBLIC as readonly string[]).includes(view ?? '');

/** Years of the Persian calendar with official data. A test compares them with the data. */
export const CALENDAR_YEARS: readonly number[] = [1405, 1406];

/** All pages with an address of their own, besides the calendar itself. */
export const PAGES: readonly Target[] = [
  'science',
  ...SCIENCE.map((id) => `science/${id}` as const),
  'history',
  ...HISTORY.map((id) => `history/${id}` as const),
  ...CALENDAR_YEARS.map((year) => `calendar/${year}` as const),
  'nowruz',
  'ramadan',
  'converter',
  'age',
  'occasions',
  'subscribe',
  'install',
  'about',
];

export interface Place {
  readonly view: View;
  /** "easter" in "history/easter". */
  readonly subpage: string;
  /** The language that the address asks for. */
  readonly locale: Locale | undefined;
}

/** The app contains one file only; there, all views are behind a "#". */
const ONE_FILE = import.meta.env.MODE === 'android';
/** Where the website begins: "/", or a folder with a slash at its end. */
const BASE = import.meta.env.BASE_URL;

/** The address of a view: "/de/history/easter/", or "/de/#week" for a view of the calendar. */
export function to(target: Target, locale: Locale, base = BASE): string {
  if (ONE_FILE) return `#${target}`;
  const view = target.split('/')[0];
  if (isPublic(view)) return `${base}${locale}/${target}/`;
  // Persian is the language of the start page.
  const home = locale === 'fa' ? base : `${base}${locale}/`;
  return target === 'month' ? home : `${home}#${target}`;
}

/** Each language has its own, because an app on the home screen of an iPhone starts without settings. */
export const manifestOf = (locale: Locale, base = BASE): string =>
  `${base}manifest${locale === 'fa' ? '' : `-${locale}`}.webmanifest`;

/** The view of an address, whether it is written as a path or behind a "#". */
export function placeOf(pathname: string, hash: string, base = BASE): Place {
  const path = !ONE_FILE && pathname.startsWith(base) ? pathname.slice(base.length) : '';
  const [first, view, subpage = ''] = path.split('/');
  const locale = LOCALES.find((item) => item === first);
  if (locale && isPublic(view)) return { view, subpage, locale };
  const [name, part = ''] = hash.slice(1).split('/');
  return { view: VIEWS.find((item) => item === name) ?? 'month', subpage: part, locale };
}

/** An address with a "#" that has a page of its own now, as in old links and bookmarks. */
export function isOutdated(pathname: string, hash: string): boolean {
  if (ONE_FILE) return false;
  return isPublic(hash.slice(1).split('/')[0]) && isPublic(placeOf(pathname, hash).view);
}

/**
 * Whether the language of the address counts more than the one of the settings. A link to an event
 * has the language of the sender, which matters only to those who have no settings yet.
 */
export const asksFor = ({ view, locale }: Place): Locale | undefined =>
  isPublic(view) && view !== 'event' ? locale : undefined;

/** The paths of all pages in all languages, and of the calendar itself. */
export const PATHS: ReadonlySet<string> = new Set(
  LOCALES.flatMap((locale) => (['month', ...PAGES] as const).map((page) => to(page, locale))),
);
