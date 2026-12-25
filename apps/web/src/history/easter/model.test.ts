import { describe, expect, it } from 'vitest';
import { engine } from '../../calendar';
import { easterOf, RECKONINGS } from './model';

/** Month and day from 1900 to 2099, from the list of the United States Census Bureau. */
const WESTERN =
  '0415 0407 0330 0412 0403 0423 0415 0331 0419 0411 0327 0416 0407 0323 0412 0404 0423 0408 0331 0420 0404 0327 0416 0401 0420 0412 0404 0417 0408 0331 0420 0405 0327 0416 0401 0421 0412 0328 0417 0409 0324 0413 0405 0425 0409 0401 0421 0406 0328 0417 0409 0325 0413 0405 0418 0410 0401 0421 0406 0329 0417 0402 0422 0414 0329 0418 0410 0326 0414 0406 0329 0411 0402 0422 0414 0330 0418 0410 0326 0415 0406 0419 0411 0403 0422 0407 0330 0419 0403 0326 0415 0331 0419 0411 0403 0416 0407 0330 0412 0404 0423 0415 0331 0420 0411 0327 0416 0408 0323 0412 0404 0424 0408 0331 0420 0405 0327 0416 0401 0421 0412 0404 0417 0409 0331 0420 0405 0328 0416 0401 0421 0413 0328 0417 0409 0325 0413 0405 0425 0410 0401 0421 0406 0329 0417 0409 0325 0414 0405 0418 0410 0402 0421 0406 0329 0418 0402 0422 0414 0330 0418 0410 0326 0415 0406 0329 0411 0403 0422 0414 0330 0419 0410 0326 0415 0407 0419 0411 0403 0423 0407 0330 0419 0404 0326 0415 0331 0420 0411 0403 0416 0408 0330 0412 0404 0424 0415 0331 0420 0412';
/**
 * From 2001 to 2025, from the table of the World Council of Churches (Aleppo, 1997). For 2025 it has
 * 20 May as the orthodox date, which is no Sunday; 20 April is right.
 */
const ORTHODOX =
  '0415 0505 0427 0411 0501 0423 0408 0427 0419 0404 0424 0415 0505 0420 0412 0501 0416 0408 0428 0419 0502 0424 0416 0505 0420';
const SKY =
  '0415 0331 0420 0411 0327 0416 0408 0323 0412 0404 0424 0408 0331 0420 0405 0327 0416 0401 0324 0412 0404 0417 0409 0331 0420';
const FULL_MOONS =
  '0408 0328 0416 0405 0325 0413 0402 0321 0409 0330 0418 0406 0327 0415 0404 0323 0411 0331 0321 0408 0328 0416 0406 0325 0413';

const monthAndDay = (value: number) => {
  const { month, day } = engine.fromDayNumber(value, 'gregorian');
  return `${String(month).padStart(2, '0')}${String(day).padStart(2, '0')}`;
};
const years = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

describe('easterOf', () => {
  it('agrees with the published dates', () => {
    const list = (from: number, to: number, reckoning: (typeof RECKONINGS)[number]) =>
      years(from, to)
        .map((year) => monthAndDay(easterOf(year, reckoning).easter))
        .join(' ');
    expect(list(1900, 2099, 'western')).toBe(WESTERN);
    expect(list(2001, 2025, 'orthodox')).toBe(ORTHODOX);
    expect(list(2001, 2025, 'sky')).toBe(SKY);
  });

  it('finds the full moon in the sky', () => {
    const found = years(2001, 2025).map((year) => monthAndDay(easterOf(year, 'sky').fullMoon));
    expect(found.join(' ')).toBe(FULL_MOONS);
  });

  it('is a Sunday after the full moon', () => {
    for (const year of years(1900, 2099))
      for (const reckoning of RECKONINGS) {
        const { spring, fullMoon, easter } = easterOf(year, reckoning);
        expect((easter + 1) % 7).toBe(0);
        expect(fullMoon).toBeGreaterThanOrEqual(spring);
        expect(easter - fullMoon).toBeGreaterThan(0);
        expect(easter - fullMoon).toBeLessThanOrEqual(7);
      }
  });

  it('is never earlier in the orthodox churches, and at most five weeks later', () => {
    const later = years(1900, 2099).map(
      (year) => (easterOf(year, 'orthodox').easter - easterOf(year, 'western').easter) / 7,
    );
    expect([...new Set(later)].sort()).toEqual([0, 1, 4, 5]);
  });
});
