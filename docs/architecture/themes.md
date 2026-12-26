# Themes of the start page

On special days, the month view gets a band with a picture and a greeting, and the page takes the colors of the theme
(`apps/web/src/themes/`).

- **`themes.ts`** lists the themes: the group, the days, the colors, the picture, and a card or page that fits. Days are IDs of
  the calendar data. Halloween, Valentine's Day and New Year are customs with a fixed date and are written there; they do not
  become occasions of the calendar.
- **`model.ts`** finds the themes of a day. The first one decides how the page looks, the others are mentioned ("Also today").
  The order of the groups comes from the settings; at first, mourning is before every feast. What lasts for weeks (Ramadan,
  Nowruz) stands behind a single day, except on its own holidays.
- **Mourning** is black on every screen, without a card and without anything festive. Only the days that are public holidays
  have it; `themeAllMourning` adds the others, about twice as many. Religious themes show no people.
- **Colors**: `use-colors.ts` replaces a few variables of the page. A test checks the contrast of every combination, also for
  dark screens. In the Android app, `BarsPlugin` gives the bars of the system the same color. Users can keep the picture and leave the colors as they are. Paper stays white.
- **Pictures** are parts of the motifs of the greeting cards. They are loaded only when a day has a theme.
- **Settings** (`themeOrder`, `themesOff`, `themeColors`, `themeHidden`) are part of the backup. Switching off a group of
  occasions in the calendar does not switch off its theme, and the other way round.
- State holidays of the Islamic Republic have no theme. They are in the calendar like all others.
- The browser tests run with all themes switched off, so that they do not depend on the day. `themes.spec.ts` has its own.
