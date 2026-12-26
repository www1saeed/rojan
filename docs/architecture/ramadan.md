# Ramadan

The page `ramadan` (`apps/web/src/ramadan/`) is public and written in advance for search engines, with Tehran as the example.

- **Dates** come from the lunar calendar of the app. As long as the first day or Eid al-Fitr is not official there, the page,
  the print and the picture say that the dates are expected.
- **Times** come from `@rojan/prayer-times` with the method and the night rule of the settings. The fast ends at Maghrib, and
  begins at dawn or, if the user wants, some minutes earlier (`imsak` in the settings). There is no margin at first, because
  the customs differ.
- **Nights of Qadr** are those of the Iranian calendar data. The page says that others keep the 27th night.
- **A city** chosen on the page is only for looking; the place for the prayer times of the app stays the same.
- Where the sun does not rise or set, the page shows no times and says why.
- **Reminders** (`alerts.ts`) before the end of Sahar and at Iftar are planned together with those for the prayer times, until the
  end of the current or next Ramadan. If Maghrib has an alert too, only the louder one of both remains. A website reminds only
  while it is open, and only with notifications.
- **The diary** (`diary.ts`, records `fasts` next to the events) has one entry per day: fasted, missed, or missed and made up later.
  Its ID is the date, so two devices mean the same day, and at an exchange the later entry counts. The date is that of the
  world and not the number of the day, so a corrected beginning of Ramadan moves no entry. Entries that then lie outside of
  Ramadan are kept, but not counted. A backup with a diary has version 8. Rojan counts and gives no religious advice.

## Day plan

- The plan (`plan.ts`) is a setting, like the checklist for Nowruz: it is part of a backup, but an exchange with another
  device leaves it out. It is for one lunar year; for the next one, only the tasks for every day stay.
- `quran.ts` has only numbers: how many verses each surah has, and where the thirty parts (juz) begin. They were compared with the
  public data of alquran.cloud. Rojan has no text of the Quran.
- "Spread" uses whole parts and goes on after the last portion that was ticked. If the month turns out to have only 29 days,
  the last day also gets what was planned for the 30th.
- The record `fasts-owed` in `fasts` counts days to be made up that have no date. Together with the open days of the diary, they are the number that the
  user sees. If the user enters fewer than the diary has, its oldest days count as made up.
- The card on the start page appears only with the setting `ramadan`. The page itself is always public.
