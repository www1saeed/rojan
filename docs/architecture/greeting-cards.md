# Greeting cards

The view `#cards` draws a card of 1080 × 1350 points on a canvas and hands it over as a PNG. Everything happens on the
device: no picture is loaded, and no text leaves it before the user shares the card.

- **Motifs** (`apps/web/src/cards/motifs.ts`) are programs, not files. Each one has three palettes, a box for the text and
  the occasions that it suits best. Chance comes from a fixed seed, so a card looks the same every time. A test checks the
  contrast of the text on every paper.
- **Text** (`card.ts`) starts large and shrinks until it fits its box. Every line has the direction of its first letter,
  so Persian and Latin lines can stand on one card.
- **Fonts** (`fonts.ts`) come in pairs for Persian and Latin letters: Noto Nastaliq Urdu with Dancing Script, Markazi Text
  with Playfair Display, Lalezar for both, and Vazirmatn. All are under the SIL Open Font License, which is listed on the
  page about Rojan. They are about 300 kB, so the website loads them only when they are chosen, and keeps them. The
  digits of Noto Nastaliq Urdu have Urdu shapes, so lines with digits use Markazi Text.
- **Handover:** another view passes the occasion, the name and the age through the storage of the tab
  (`handover.ts`), never through the address.
- **Sharing:** the website uses the dialog of the browser where it takes pictures, and a download elsewhere. In the
  Android app, `FilesPlugin.java` gets the picture in Base64.

## Not there yet

Free design: own photos, and moving or resizing the parts of a card.
