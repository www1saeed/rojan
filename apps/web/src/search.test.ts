import { bundledData } from '@rojan/calendar-data';
import { describe, expect, it } from 'vitest';
import { inGroups, occasionFilter } from './search';

const find = (query: string) => bundledData.events.filter(occasionFilter(query)).map((e) => e.id);

describe('occasion search', () => {
  it('finds a title in every language, without case and accents', () => {
    for (const query of ['yalda', 'YALDA', 'یلدا', 'Yalda-Nacht']) {
      expect(find(query), query).toEqual(['ir-yalda-night']);
    }
    expect(find('fruhlingsfest')).toEqual(['ir-mid-spring-festival']);
    expect(find('Grossen')).toEqual(['ir-cyrus-the-great-day']);
  });

  it('accepts Arabic letters and every way to write compound words', () => {
    expect(find('سعدي')).toEqual(['ir-saadi-day']);
    for (const query of ['آتش‌نشانی', 'آتش نشانی', 'اتشنشانی']) {
      expect(find(query), query).toEqual(['ir-firefighting-and-safety-day']);
    }
  });

  it('needs every word, in any order', () => {
    expect(find('reza imam birth')).toEqual(['ir-birth-of-imam-reza']);
    expect(find('imam nowruz')).toEqual([]);
  });

  it('matches everything without a word', () => {
    expect(find('  ')).toHaveLength(bundledData.events.length);
  });
});

describe('groups of occasions', () => {
  const inside = (...groups: Parameters<typeof inGroups>[0]) =>
    bundledData.events.filter(inGroups(groups)).map((e) => e.id);

  it('counts a holiday for its category as well', () => {
    expect(inside('religious')).toContain('ir-ashura');
    expect(inside('religious')).not.toContain('ir-nowruz-1');
    expect(inside('holiday')).toHaveLength(bundledData.events.filter((e) => e.isHoliday).length);
  });

  it('joins several groups', () => {
    const both = inside('ancient', 'professional');
    expect(both).toHaveLength(inside('ancient').length + inside('professional').length);
    expect(both).toContain('ir-pilots-day');
  });
});
