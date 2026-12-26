import { LOCALES } from '@rojan/localization';
import { textFilter } from '../search';
import { OCCASIONS, type Occasion } from './motif';
import { fitting, MOTIF_IDS, MOTIFS, type MotifId } from './motifs';
import { TEXTS, WORDS } from './texts';

export interface Template {
  readonly occasion: Occasion;
  readonly motif: MotifId;
}

const inAll = (keys: readonly (keyof (typeof TEXTS)['en'])[], more = ''): string =>
  [...LOCALES.flatMap((locale) => keys.map((key) => TEXTS[locale][key])), more].join('\n');
const occasionText = (id: Occasion) => inAll([`occasion.${id}`], WORDS[id]);
const motifText = (id: MotifId) =>
  inAll([`motif.${id}`, ...MOTIFS[id].styles.map((style) => `style.${style}` as const)], WORDS[id]);

/** Templates for a word in any language. Without a named occasion, the chosen one stays. */
export function findTemplates(query: string, chosen: Occasion): readonly Template[] {
  const matches = textFilter(query);
  const forOccasion = OCCASIONS.filter((id) => matches(occasionText(id))).flatMap((occasion) =>
    fitting(occasion).map((motif) => ({ occasion, motif })),
  );
  const ofMotif = MOTIF_IDS.filter((id) => matches(motifText(id))).map((motif) => ({
    occasion: chosen,
    motif,
  }));
  // "birthday flowers" names both.
  const both =
    forOccasion.length + ofMotif.length > 0
      ? []
      : OCCASIONS.flatMap((occasion) =>
          fitting(occasion)
            .filter((motif) => matches(`${occasionText(occasion)}\n${motifText(motif)}`))
            .map((motif) => ({ occasion, motif })),
        );
  const found = new Map(
    [...forOccasion, ...ofMotif, ...both].map((item) => [`${item.occasion}-${item.motif}`, item]),
  );
  return [...found.values()];
}
