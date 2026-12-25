import { describe, expect, it } from 'vitest';
import { engine } from '../../calendar';
import { chineseYear, FIRST_YEAR, LAST_YEAR } from './model';

/** Month and day of the new year from 1901 on, read from the tables of the Hong Kong Observatory. */
const NEW_YEARS =
  '0219 0208 0129 0216 0204 0125 0213 0202 0122 0210 0130 0218 0206 0126 0214 0203 0123 0211 0201 0220 0208 0128 0216 0205 0124 0213 0202 0123 0210 0130 0217 0206 0126 0214 0204 0124 0211 0131 0219 0208 0127 0215 0205 0125 0213 0202 0122 0210 0129 0217 0206 0127 0214 0203 0124 0212 0131 0218 0208 0128 0215 0205 0125 0213 0202 0121 0209 0130 0217 0206 0127 0215 0203 0123 0211 0131 0218 0207 0128 0216 0205 0125 0213 0202 0220 0209 0129 0217 0206 0127 0215 0204 0123 0210 0131 0219 0207 0128 0216 0205 0124 0212 0201 0122 0209 0129 0218 0207 0126 0214 0203 0123 0210 0131 0219 0208 0128 0216 0205 0125 0212 0201 0122 0210 0129 0217 0206 0126 0213 0203 0123 0211 0131 0219 0208 0128 0215 0204 0124 0212 0201 0122 0210 0130 0217 0206 0126 0214 0202 0123 0211 0201 0219 0208 0128 0215 0204 0124 0212 0202 0121 0209 0129 0217 0205 0126 0214 0203 0123 0211 0131 0219 0207 0127 0215 0205 0124 0212 0202 0122 0209 0129 0217 0206 0126 0214 0203 0124 0210 0130 0218 0207 0127 0215 0205 0125 0212 0201 0121'.split(
    ' ',
  );
/** Years with a leap month, and the month that it follows. */
const LEAP_MONTHS = {
  1903: 5,
  1906: 4,
  1909: 2,
  1911: 6,
  1914: 5,
  1917: 2,
  1919: 7,
  1922: 5,
  1925: 4,
  1928: 2,
  1930: 6,
  1933: 5,
  1936: 3,
  1938: 7,
  1941: 6,
  1944: 4,
  1947: 2,
  1949: 7,
  1952: 5,
  1955: 3,
  1957: 8,
  1960: 6,
  1963: 4,
  1966: 3,
  1968: 7,
  1971: 5,
  1974: 4,
  1976: 8,
  1979: 6,
  1982: 4,
  1984: 10,
  1987: 6,
  1990: 5,
  1993: 3,
  1995: 8,
  1998: 5,
  2001: 4,
  2004: 2,
  2006: 7,
  2009: 5,
  2012: 4,
  2014: 9,
  2017: 6,
  2020: 4,
  2023: 2,
  2025: 6,
  2028: 5,
  2031: 3,
  2033: 11,
  2036: 6,
  2039: 5,
  2042: 2,
  2044: 7,
  2047: 5,
  2050: 3,
  2052: 8,
  2055: 6,
  2058: 4,
  2061: 3,
  2063: 7,
  2066: 5,
  2069: 4,
  2071: 8,
  2074: 6,
  2077: 4,
  2080: 3,
  2082: 7,
  2085: 5,
  2088: 4,
  2090: 8,
  2093: 6,
  2096: 4,
  2099: 2,
};

describe('chineseYear', () => {
  it('agrees with the tables of the Hong Kong Observatory', () => {
    const found: string[] = [];
    const leaps: Record<number, number> = {};
    for (let year = FIRST_YEAR; year <= LAST_YEAR; year += 1) {
      const { start, leap } = chineseYear(year);
      const { month, day } = engine.fromDayNumber(start, 'gregorian');
      found.push(`${String(month).padStart(2, '0')}${String(day).padStart(2, '0')}`);
      if (leap) leaps[year] = leap;
    }
    expect(found).toEqual(NEW_YEARS);
    expect(leaps).toEqual(LEAP_MONTHS);
  });

  it('has months without a gap', () => {
    for (const year of [1917, 2025, 2026, 2033]) {
      const { months, start, end } = chineseYear(year);
      expect(months).toHaveLength([1917, 2025, 2033].includes(year) ? 13 : 12);
      expect(months.reduce((sum, { length }) => sum + length, start)).toBe(end);
      expect(end).toBe(chineseYear(year + 1).start);
      for (const { length } of months) expect([29, 30]).toContain(length);
    }
  });
});
