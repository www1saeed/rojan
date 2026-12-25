import { describe, expect, it } from 'vitest';
import { engine } from '../../calendar';
import { calculatedYear, SCHEMES } from './model';

describe('calculatedYear', () => {
  it('agrees with the civil calendar of the Unicode project', () => {
    const format = new Intl.DateTimeFormat('en-u-ca-islamic-civil', {
      timeZone: 'UTC',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    });
    const unix = engine.toDayNumber({ calendar: 'gregorian', year: 1970, month: 1, day: 1 });
    for (let year = 1; year <= 1500; year += 1) {
      const date = new Date((calculatedYear(year, 'khwarizmi') - unix) * 86_400_000);
      expect(format.format(date), String(year)).toMatch(new RegExp(`^1/1/${year}\\b`));
    }
  });

  it('has 10631 days in 30 years, in both ways', () => {
    for (const scheme of ['khwarizmi', 'other'] as const) {
      expect(SCHEMES[scheme]).toHaveLength(11);
      expect(calculatedYear(31, scheme) - calculatedYear(1, scheme)).toBe(10_631);
    }
  });
});
