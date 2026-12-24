# Calendar files

`packages/ical` writes iCalendar files (RFC 5545). It is independent of the app. Tests compare the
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
