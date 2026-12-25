import type { DayNumber } from '@rojan/calendar-core';
import { sunAt } from '@rojan/calendar-core/astronomy';
import { newYearDay } from '../../science/new-year/model';
import { CONSTELLATIONS, type ConstellationId } from './constellations';

/** Twelve equal parts of the way of the sun, from the March equinox on. */
export const SIGNS = [
  'ari',
  'tau',
  'gem',
  'cnc',
  'leo',
  'vir',
  'lib',
  'sco',
  'sgr',
  'cap',
  'aqr',
  'psc',
] as const satisfies readonly ConstellationId[];

const turn = (degrees: number) => ((degrees % 360) + 360) % 360;
/** The shorter way from one longitude to another, from -180 to 180. */
export const apart = (from: number, to: number) => turn(to - from + 180) - 180;

/**
 * How far the stars have moved against the equinox since the year 2000, in degrees (Meeus, chapter
 * 21). Changes of the latitude are below half a degree in the years shown here and are left out.
 */
export function precession(year: number): number {
  const t = (year - 2000) / 100;
  return (5029.0966 * t + 1.11113 * t ** 2) / 3600;
}

/** Ecliptic longitude of the sun at noon in Tehran. */
export const sunOn = (day: DayNumber) => sunAt(day - 3.5 / 24).longitude;

export const signAt = (longitude: number) => SIGNS[Math.floor(turn(longitude) / 30)]!;

/** The constellation behind the sun in a year. */
export function constellationAt(longitude: number, year: number): ConstellationId {
  const then = turn(longitude - precession(year));
  // Pisces is the last one and goes on after 0 degrees.
  return CONSTELLATIONS.findLast(({ from }) => from <= then)?.id ?? 'psc';
}

/** The day, in Iran time, on which the sun reaches a longitude in a solar hijri year. */
export function dayOf(longitude: number, solarYear: number): DayNumber {
  const start = newYearDay(solarYear);
  let time = start + (turn(longitude) / 360) * 365.2422;
  // The sun moves by about one degree a day, so this comes closer very fast.
  for (let i = 0; i < 6; i += 1) time += apart(sunAt(time).longitude, longitude) * 1.0146;
  return Math.floor(time + 0.5 + 3.5 / 24);
}

/** Each constellation with the day on which the sun enters it and the number of days. */
export function passage(solarYear: number) {
  const shift = precession(solarYear + 621);
  return CONSTELLATIONS.map(({ id, from }, i) => {
    const day = dayOf(from + shift, solarYear);
    // The last one ends in the next year.
    const next = CONSTELLATIONS[i + 1];
    const end = next
      ? dayOf(next.from + shift, solarYear)
      : dayOf(CONSTELLATIONS[0].from + shift, solarYear + 1);
    return { id, day, length: end - day };
  });
}
