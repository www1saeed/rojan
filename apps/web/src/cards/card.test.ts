import { LOCALES } from '@rojan/localization';
import { describe, expect, it } from 'vitest';
import { balanced, directionOf, partsOf, wrap } from './card';
import { randomFrom } from './draw';
import { OCCASIONS } from './motif';
import { fitting, MOTIF_IDS, MOTIFS, motifsFor } from './motifs';
import { findTemplates } from './search';
import { IDEAS } from './texts';

const measure = (line: string) => line.length;

/** Contrast of two colors, as WCAG defines it. */
function contrast(a: string, b: string): number {
  const light = (color: string) => {
    const [r, g, bl] = [1, 3, 5]
      .map((i) => parseInt(color.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [
      number,
      number,
      number,
    ];
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}

describe('cards', () => {
  it('breaks lines between words and keeps those of the writer', () => {
    expect(wrap('one two three four', 9, measure)).toEqual(['one two', 'three', 'four']);
    expect(wrap(' a\nb  c ', 9, measure)).toEqual(['a', 'b c']);
    expect(wrap('unbreakable word', 5, measure)).toEqual(['unbreakable', 'word']);
  });

  it('leaves no word alone at the end', () => {
    expect(balanced('one two three four five', 18, measure)).toEqual([
      'one two three',
      'four five',
    ]);
    expect(balanced('one two', 18, measure)).toEqual(['one two']);
  });

  it('writes each line in the direction of its first letter', () => {
    expect(directionOf('۳۴ سالگی')).toBe('rtl');
    expect(directionOf('34 years, سارا')).toBe('ltr');
    expect(directionOf('«سارا»')).toBe('rtl');
    expect(directionOf('۱۴۰۶')).toBe('rtl');
  });

  it('draws Persian words in parts, and other lines as a whole', () => {
    expect(partsOf('اتفاق\u200cهای خوب')).toEqual(['اتفاق', 'های خوب']);
    expect(partsOf('Sara\u200cجان')).toEqual(['Sara\u200cجان']);
  });

  it('draws the same card every time', () => {
    const [a, b] = [randomFrom(7), randomFrom(7)];
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it('offers fitting motifs first, and all of them', () => {
    expect(motifsFor('birthday')[0]).toBe('confetti');
    expect(motifsFor('nowruz')[0]).toBe('spring');
    expect(motifsFor('yalda')[0]).toBe('pomegranates');
    expect(motifsFor('condolence')[0]).toBe('candle');
    expect(motifsFor('christmas')[0]).toBe('fir');
    for (const occasion of OCCASIONS) {
      expect(motifsFor(occasion)).toHaveLength(MOTIF_IDS.length);
      expect(fitting(occasion), occasion).not.toHaveLength(0);
    }
  });

  it('keeps every text readable on its paper', () => {
    for (const id of MOTIF_IDS) {
      const { palettes } = MOTIFS[id];
      for (const { paper, panel, ink, accent } of palettes) {
        for (const ground of panel ? [panel] : paper) {
          // Large letters need a contrast of 3.
          expect(contrast(ink, ground), `${id} ${ink} ${ground}`).toBeGreaterThan(3);
          expect(contrast(accent, ground), `${id} ${accent} ${ground}`).toBeGreaterThan(3);
        }
      }
    }
  });

  it('has ideas for every occasion in every language', () => {
    for (const locale of LOCALES) {
      for (const occasion of OCCASIONS) {
        const { greeting, message } = IDEAS[locale][occasion];
        for (const ideas of [greeting, message]) {
          expect(ideas.length).toBeGreaterThanOrEqual(2);
          expect(new Set(ideas).size).toBe(ideas.length);
        }
        for (const idea of greeting) expect(idea.length).toBeLessThanOrEqual(60);
        for (const idea of message) expect(idea.length).toBeLessThanOrEqual(240);
      }
    }
  });

  it.each([
    ['Weihnachten', 'christmas-fir'],
    ['xmas', 'christmas-fir'],
    ['silvester', 'newyear-fireworks'],
    ['Ostern', 'easter-eggs'],
    ['halloween', 'halloween-pumpkins'],
    ['valentinstag', 'valentine-hearts'],
    ['عيد قربان', 'adha-mosque'],
    ['قالی', 'birthday-carpet'],
    ['Teppich', 'birthday-carpet'],
    ['مینیاتور', 'birthday-miniature'],
    ['Rosen', 'birthday-roses'],
    ['mother roses', 'mother-roses'],
    ['Hochzeit Blumen', 'wedding-roses'],
  ])('finds a template for "%s"', (query, expected) => {
    const found = findTemplates(query, 'birthday').map((t) => `${t.occasion}-${t.motif}`);
    expect(found).toContain(expected);
    expect(new Set(found).size).toBe(found.length);
  });

  it('finds nothing for a word that no template has', () => {
    expect(findTemplates('qwertz', 'birthday')).toEqual([]);
  });
});
