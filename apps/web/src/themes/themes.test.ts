import { bundledData } from '@rojan/calendar-data';
import type { PersonalOccurrence } from '@rojan/event-engine';
import { describe, expect, it } from 'vitest';
import { engine, eventCalendar } from '../calendar';
import { CARD_OF } from '../cards/occasion-cards';
import { MOTIFS } from '../cards/motifs';
import { parseOrder, THEME_GROUPS, type ThemeGroup } from './groups';
import { themesOn } from './model';
import { HUES, THEME_IDS, themeOf } from './themes';

const day = (year: number, month: number, date: number) =>
  engine.toDayNumber({ calendar: 'gregorian', year, month, day: date });
const on = (
  number: number,
  order: readonly ThemeGroup[] = THEME_GROUPS,
  off: readonly ThemeGroup[] = [],
  people: readonly PersonalOccurrence[] = [],
  allMourning = false,
) =>
  themesOn(number, eventCalendar.between(number, number), people, { order, off, allMourning }).map(
    ({ id }) => id,
  );
const dayOf = (id: string, from: number) =>
  eventCalendar.between(from, from + 400).find(({ event }) => event.id === id)!.day;
const NOW = day(2026, 6, 1);
const BIRTHDAY = [
  { event: { id: 'x', title: 'Sara', person: { kind: 'birthday', yearKnown: true } }, step: 3 },
] as unknown as readonly PersonalOccurrence[];

function luminance(color: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const value = parseInt(color.slice(i, i + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
const contrast = (a: string, b: string) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high! + 0.05) / (low! + 0.05);
};

describe('the themes of the start page', () => {
  it('know only occasions of the calendar, and each of them once', () => {
    const known = new Set(bundledData.events.map(({ id }) => id));
    const used = THEME_IDS.flatMap((id) => themeOf(id).days.events ?? []);
    expect(used.filter((id) => !known.has(id))).toEqual([]);
    expect(new Set(used).size).toBe(used.length);
  });

  it('are black on days of mourning, and never offer a card then', () => {
    for (const id of THEME_IDS) {
      const { still, group, card, days, art } = themeOf(id);
      expect(still === true).toBe(group === 'mourning' || id === 'goodFriday');
      if (!still) continue;
      expect(card).toBeUndefined();
      expect(days.events!.filter((event) => CARD_OF[event])).toEqual([]);
      expect(art[0]).toBe('candle');
    }
    // Everything that the calendar calls a martyrdom of an imam has the theme of mourning.
    const still = THEME_IDS.filter((id) => themeOf(id).still).flatMap(
      (id) => themeOf(id).days.events ?? [],
    );
    const martyrdoms = bundledData.events
      .map(({ id }) => id)
      .filter((id) => /martyrdom-of-(imam|fatima)|imam-.*-martyrdom|fatima-martyrdom/.test(id));
    expect(martyrdoms.length).toBeGreaterThan(10);
    expect(martyrdoms.filter((id) => !still.includes(id))).toEqual([]);
  });

  it('can be read on every screen', () => {
    const text = ['#1d2530', '#eceff3'];
    const surface = ['#ffffff', '#1b2129'];
    const muted = ['#5b6470', '#a9b3c0'];
    const onStrong = ['#ffffff', '#07211f'];
    for (const { strong, soft, ground } of Object.values(HUES)) {
      for (const i of [0, 1] as const) {
        expect(contrast(strong[i], surface[i]!)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(strong[i], ground[i])).toBeGreaterThanOrEqual(4.5);
        expect(contrast(strong[i], soft[i])).toBeGreaterThanOrEqual(4.5);
        expect(contrast(strong[i], onStrong[i]!)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(text[i]!, soft[i])).toBeGreaterThanOrEqual(4.5);
        expect(contrast(muted[i]!, ground[i])).toBeGreaterThanOrEqual(4.5);
        expect(contrast(muted[i]!, soft[i])).toBeGreaterThanOrEqual(4.5);
      }
    }
    for (const id of THEME_IDS) {
      const { hero, art } = themeOf(id);
      for (const color of [hero.from, hero.to]) {
        expect(contrast(hero.ink, color), id).toBeGreaterThanOrEqual(4.5);
        expect(contrast(hero.accent, color), id).toBeGreaterThanOrEqual(4.5);
      }
      if (art !== 'bonfire') expect(MOTIFS[art[0]].palettes[art[1]], id).toBeDefined();
    }
  });

  it('fit the day', () => {
    expect(on(day(2026, 10, 31))[0]).toBe('halloween');
    // In 2026, a day of mourning is on the same day, but it is not a holiday.
    expect(on(day(2026, 12, 25))).toEqual(['christmas', 'poetry']);
    expect(on(day(2026, 12, 25), THEME_GROUPS, [], [], true).slice(0, 2)).toEqual([
      'mourning',
      'christmas',
    ]);
    expect(on(day(2026, 12, 31))[0]).toBe('newYearsEve');
    expect(on(dayOf('ir-ashura', NOW))[0]).toBe('ashura');
    expect(on(dayOf('ir-yalda-night', NOW))).toContain('yalda');
    expect(on(dayOf('ir-nowruz-1', NOW))).toContain('nowruz');
    expect(on(day(2027, 2, 9))).toContain('ramadan');
  });

  it('are black on the holidays of mourning, and on the others only on request', () => {
    const still = (all: boolean) =>
      Array.from({ length: 355 }, (_, i) => dayOf('ir-ashura', NOW) + i).filter((number) =>
        on(number, THEME_GROUPS, [], [], all).some((id) => id === 'ashura' || id === 'mourning'),
      ).length;
    expect(still(false)).toBe(9);
    expect(still(true)).toBeGreaterThan(18);
  });

  it('put mourning before a feast until the user wants something else', () => {
    const ashura = dayOf('ir-ashura', NOW);
    expect(on(ashura, THEME_GROUPS, [], BIRTHDAY).slice(0, 2)).toEqual(['ashura', 'birthday']);
    const order = parseOrder(['birthday', 'mourning']);
    expect(on(ashura, order, [], BIRTHDAY)[0]).toBe('birthday');
    expect(on(ashura, THEME_GROUPS, ['mourning'])).not.toContain('ashura');
  });

  it('put a single day before what lasts for weeks', () => {
    const nowruz = dayOf('ir-nowruz-1', NOW) + 7;
    expect(on(nowruz, THEME_GROUPS, [], BIRTHDAY)[0]).toBe('birthday');
    // World Water Day is on the second day of Nowruz, which is a holiday itself.
    expect(on(day(2027, 3, 22)).slice(0, 2)).toEqual(['nowruz', 'earth']);
    const order = parseOrder(['religious', 'persian', 'birthday']);
    const ramadan = day(2027, 2, 9);
    expect(on(ramadan, order, [], BIRTHDAY)[0]).toBe('birthday');
  });

  it('have an order that survives old and broken settings', () => {
    expect(parseOrder(undefined)).toEqual(THEME_GROUPS);
    expect(parseOrder(['persian', 'nonsense', 'persian', 7])).toEqual([
      'persian',
      ...THEME_GROUPS.filter((group) => group !== 'persian'),
    ]);
  });
});
