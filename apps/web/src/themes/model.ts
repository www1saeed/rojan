import type { DayNumber } from '@rojan/calendar-core';
import type { EventOccurrence } from '@rojan/calendar-data';
import type { PersonalOccurrence } from '@rojan/event-engine';
import { engine } from '../calendar';
import type { ThemeGroup } from './groups';
import { THEME_IDS, themeOf, type ThemeId } from './themes';

export interface Found {
  readonly id: ThemeId;
  /** Occasions of the calendar that belong to the theme and are on this day. */
  readonly occasions: readonly EventOccurrence[];
  readonly people: readonly PersonalOccurrence[];
}

export interface Wishes {
  /** The first group comes first when several have a day. */
  readonly order: readonly ThemeGroup[];
  readonly off: readonly ThemeGroup[];
  /** Also days of mourning on which people work. */
  readonly allMourning: boolean;
}

/**
 * The themes of a day. The first one decides how the page looks; the others are only mentioned.
 * What lasts for weeks stands behind what is only on this day, except on its own holidays.
 */
export function themesOn(
  day: DayNumber,
  occasions: readonly EventOccurrence[],
  personal: readonly PersonalOccurrence[],
  { order, off, allMourning }: Wishes,
): readonly Found[] {
  const gregorian = engine.fromDayNumber(day, 'gregorian');
  const solar = engine.fromDayNumber(day, 'solar-hijri');
  const lunar = engine.fromDayNumber(day, 'lunar-hijri');
  const found: Found[] = [];
  for (const id of THEME_IDS) {
    const { days, group } = themeOf(id);
    if (off.includes(group)) continue;
    const own = occasions.filter(
      ({ event }) =>
        days.events?.includes(event.id) && (group !== 'mourning' || allMourning || event.isHoliday),
    );
    const people = days.person
      ? personal.filter(({ event }) => event.person?.kind === days.person)
      : [];
    const [month, first, last] = days.solar ?? [];
    const applies =
      own.length > 0 ||
      people.length > 0 ||
      days.gregorian?.some(([m, d]) => m === gregorian.month && d === gregorian.day) ||
      (month === solar.month && solar.day >= first! && solar.day <= last!) ||
      days.lunar === lunar.month;
    if (applies) found.push({ id, occasions: own, people });
  }
  const rank = ({ id, occasions: own }: Found) => {
    const { group, season } = themeOf(id);
    return order.indexOf(group) + (season && own.length === 0 ? order.length : 0);
  };
  return found.sort((a, b) => rank(a) - rank(b));
}
