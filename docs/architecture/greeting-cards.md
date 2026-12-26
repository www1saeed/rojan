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
- **Sharing:** the dialog is the one for links (`share/ShareDialog.tsx`). The picture is made when it opens, because browsers share
  and copy only shortly after a click. No address of a service can carry a picture. On a computer, it is therefore copied and the
  service opens in a new tab; in the Android app, `FilesPlugin.java` hands it to the app of the service, or shows the list of all
  apps if that one is missing. On a phone in the browser, the list of the system is the way. The format for a status or story (1080 × 1920) puts the card in front of its own colors.

## Ways to a card

Birthdays, reminders, the day and the list of occasions offer the matching card (`occasion-cards.ts`). Only occasions on
which people send cards have one; a test makes sure that the calendar knows each of them. The name goes through the storage
of the tab and not through the address, which others could see.

## Designer

"Design it yourself" turns the card into parts that can be moved, resized and turned (`design/`).

- **Model** (`model.ts`): a design is a background and a list of parts, from the back to the front. A part has its middle,
  its angle and its size in points of the card, so it looks the same on every screen. A text may keep the colors of the
  card (`ink`, `accent`) and then changes with the palette.
- **Stage** (`Stage.tsx`): the canvas shows the card, and an invisible button lies over every part. So the parts can be
  reached with a finger, a mouse, the Tab key and a screen reader. Two fingers resize and turn; the arrow keys, plus, minus,
  comma, period and Delete do the same, and so do the fields next to the card.
- **History** (`history.ts`): a whole movement or a typed text is one step for "Undo".
- **Stickers** (`stickers.ts`) are drawn like the motifs and share their figures (`figures.ts`).
- **Photos** (`photos.ts`) are read with `createImageBitmap`, made smaller (1800 points at most) and drawn anew, so that the
  place, the time and the camera in the file are lost. They stay in the memory of the page and never leave the device,
  except as a part of the finished picture. Formats that the browser cannot read, such as HEIC outside Safari, lead to a
  message. A photo can stand in one of seven frames (`frames.ts`) or behind everything. Then a veil in the color of the
  paper keeps the text readable.
- **Storage** (`store.ts`): a designed card is stored with its first change, half a second after the last one. Cards and
  photos lie in their own database `rojan-cards`, apart from the events. A photo is stored once, even if several cards show
  it, and deleted with the last of them. Cards with parts that this version does not know stay stored, but are not listed.
  The backup file does not contain cards, because photos would make it too large; the app says so next to the list. The
  list opens in a dialog, so that it takes no room from the templates.

## Cards as a file

"My cards" have a file of their own (`design/card-file.ts`, format `rojan-cards`), because photos would make the normal backup
very large. It holds the designs, the small pictures and the photos as Base64.

- The file may come from anywhere: every value is checked, small pictures and photos must be PNG, JPEG or WebP, and what does
  not fit is left out and counted.
- Loading adds cards in one step, all or none. Of a card that is on both devices, the newer one stays.

## One card for many people

`ManyCards.tsx` takes names, one in each line, or a group of the birthday list, and draws the same card for each of them
(`many.ts`). A template is arranged anew for every name; on an own design, only the parts "name" and "years" change.

- The age comes from the birthday list. If it is not known, the line with the years is left out, because the age of somebody
  else would be wrong.
- Names are not stored. At most 60 cards are made at a time, one after the other, because each needs memory.
- Saving all at once is only there where it needs no dialog for each file (`platform.files.saveAll`).
