# Greeting cards

The view `#cards` draws a card of 1080 × 1350 points on a canvas and hands it over as a PNG. Everything happens on the
device: no picture is loaded, and no text leaves it before the user shares the card.

- **Motifs** (`motifs.ts`, `motifs-persian.ts`, `motifs-nature.ts` and `motifs-feasts.ts` in `apps/web/src/cards`) are
  programs, not files. All are our own drawings; the Persian ones follow old forms, but copy no work. Each one has three
  palettes, a box for the text and the occasions that it suits best. Chance comes from a fixed seed, so a card looks the
  same every time. A test checks the contrast of the text on every paper.
- **Occasions** (`motif.ts`) come in four groups. Every occasion has fitting motifs and ideas for the words, in three
  languages. The texts are our own, apart from a verse of Hafez. Religious motifs show no persons.
- **Search** (`search.ts`) compares the names of occasions, motifs and styles in all languages, and some more words
  (`WORDS` in `texts.ts`). Without a named occasion, the chosen one stays.
- **Text** (`card.ts`) starts large and shrinks until it fits its box. Every line has the direction of its first letter,
  so Persian and Latin lines can stand on one card.
- **Fonts** (`fonts.ts`) come in pairs for Persian and Latin letters: Noto Nastaliq Urdu with Dancing Script, Markazi Text
  with Playfair Display, Lalezar for both, and Vazirmatn. All are under the SIL Open Font License, which is listed on the
  page about Rojan. They are about 300 kB, so the website loads them only when they are chosen, and keeps them. The
  digits of Noto Nastaliq Urdu have Urdu shapes, so lines with digits use Markazi Text.
- **Handover:** another view passes the occasion, the name and the age through the storage of the tab
  (`handover.ts`), never through the address.
- **Sharing:** the button is always there. The website uses the dialog of the browser where it takes pictures; elsewhere
  it copies the picture, and if that is not possible either, it saves it. In the Android app, `FilesPlugin.java` gets the
  picture in Base64. The format for a status or story (1080 × 1920) puts the card in front of its own colors.

## Not there yet

Free design: own photos, and moving or resizing the parts of a card.
