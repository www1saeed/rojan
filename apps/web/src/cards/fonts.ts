import dancing from '@fontsource/dancing-script/files/dancing-script-latin-600-normal.woff2?url';
import lalezarArabic from '@fontsource/lalezar/files/lalezar-arabic-400-normal.woff2?url';
import lalezarLatin from '@fontsource/lalezar/files/lalezar-latin-400-normal.woff2?url';
import markazi from '@fontsource/markazi-text/files/markazi-text-arabic-600-normal.woff2?url';
import nastaliq from '@fontsource/noto-nastaliq-urdu/files/noto-nastaliq-urdu-arabic-400-normal.woff2?url';
import playfair from '@fontsource/playfair-display/files/playfair-display-latin-600-normal.woff2?url';

/** Each style has a font for Persian and one for Latin letters that go well together. */
export const FONT_IDS = ['calligraphy', 'classic', 'festive', 'modern'] as const;
export type FontId = (typeof FONT_IDS)[number];

const FILES: Record<FontId, { readonly arabic: string; readonly latin: string } | undefined> = {
  calligraphy: { arabic: nastaliq, latin: dancing },
  classic: { arabic: markazi, latin: playfair },
  festive: { arabic: lalezarArabic, latin: lalezarLatin },
  // Vazirmatn, the font of the app.
  modern: undefined,
};
// The invisible characters inside Persian words must come from the same font as the letters.
const ARABIC = 'U+0600-06FF, U+0750-077F, U+200C-200F, U+FB50-FDFF, U+FE70-FEFC';
const LATIN = 'U+0000-00FF, U+0131, U+0152-0153, U+2000-200B, U+2010-206F, U+20AC';

export const familyOf = (font: FontId): string =>
  FILES[font]
    ? `"card-${font}", "Vazirmatn Variable", sans-serif`
    : '"Vazirmatn Variable", sans-serif';

const loading = new Map<FontId, Promise<boolean>>();
const ready = new Set<FontId>();
/** Whether a font can be used right now. */
export const isLoaded = (font: FontId): boolean => ready.has(font);

/** Loads a font before something is drawn with it. False if it is missing, for example offline. */
export function loadFont(font: FontId): Promise<boolean> {
  const known = loading.get(font);
  if (known) return known;
  const files = FILES[font];
  const task = files
    ? Promise.all(
        [
          new FontFace(`card-${font}`, `url(${files.arabic})`, { unicodeRange: ARABIC }),
          new FontFace(`card-${font}`, `url(${files.latin})`, { unicodeRange: LATIN }),
        ].map(async (face) => document.fonts.add(await face.load())),
      )
    : document.fonts.load('700 40px "Vazirmatn Variable"', 'aا');
  const done = task.then(
    () => {
      ready.add(font);
      return true;
    },
    () => {
      // The next choice tries again.
      loading.delete(font);
      return false;
    },
  );
  loading.set(font, done);
  return done;
}
