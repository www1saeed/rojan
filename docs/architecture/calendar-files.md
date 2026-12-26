# Calendar files

`packages/ical` reads and writes iCalendar files (RFC 5545). It is independent of the app. Tests compare the
result with `ical.js`, an independent reader that is used in tests only.

## Export

- Times keep their time zone. The file describes every zone it names, up to ten years ahead.
- Daily and weekly series, and gregorian monthly and yearly series, keep their rule.
- Some series have no rule that other calendars understand:
  - Monthly and yearly series in the solar or lunar calendar. RFC 7529 defines such rules, but advises
    readers that do not know them to reject the event, so it could disappear silently.
  - "The next day if a month lacks this day", and "the 30th or the last day". The latter needs
    `BYSETPOS`, which common readers apply only together with weekdays.

  They are written as single events for the next five years. The app says how many series this
  concerns, and saves no file if none of their dates is left. The user has to export again later, and
  after a correction of the lunar calendar.

- Removed occurrences become `EXDATE`, reminders become `VALARM`.

## Import

- A file is untrusted input. Every event passes `checkEvent`, text is shown as text only, and there are
  limits of 10 MB and 10,000 events. A file that is cut off or wrongly nested is rejected as a whole.
- Nothing is approximated. An event with a rule, date or time zone that Rojan cannot represent exactly
  is left out and listed with the reason, for example "the last working day of the month".
- Fields that Rojan does not have, such as attendees, are listed by name. The event is imported without
  them. Internal notes of other programs (`X-MICROSOFT-…` and similar) are not listed.
- Zone names of Windows are translated to the main zone of their region. Events without a zone get the
  zone of the user, and the preview says so. Single events in UTC are shown in the user's zone.
- The UID becomes the ID of the event, so a second import updates instead of adding. An event that was
  edited in Rojan later than in the file stays as it is. If the file does not say when an event was
  changed, every edit in Rojan counts as later. An import never deletes anything.
- Changed occurrences become single events, as in Rojan itself; cancelled ones are removed. If the series
  was edited in Rojan later and stays as it is, changed occurrences are not added next to it.
- The file has to be UTF-8, as the format demands. Another encoding is rejected, because letters would
  be lost.

## Table

"Save as table" writes a CSV file for spreadsheets (`apps/web/src/table-file.ts`), one line per event or series, with
Gregorian dates. It is not meant to be imported again. Texts that a spreadsheet would run as a formula get an
apostrophe in front, because an event can come from a file of somebody else. German files use semicolons, as
Excel expects there.

## Holidays to subscribe to

The build of the website writes `ics/iran-holidays-{fa,de,en}.ics` with the public holidays of all years that have official
data (`apps/web/src/subscribe/holiday-file.ts`). There is no server: a correction reaches other calendars after the next
deployment, when they look again.

- The addresses are in the calendars of others and must never change.
- A holiday keeps its UID when the moon moves it by a day, so it moves and is not doubled. The UID has the year of the
  calendar to which the holiday belongs, because a lunar holiday can come twice in one solar year.
- Past years stay in the file.
