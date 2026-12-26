# Personal events

Types are in `packages/event-engine/src/types.ts`. The package knows neither React nor a database.

## Dates

- A **single event** stores gregorian days. It never moves, even if lunar data is corrected later.
- A **series** counts months and years in its own calendar, starting from an anchor in that calendar.
  "Every 10 Farvardin" stays on 10 Farvardin, and a lunar series follows official corrections.
- **Timed events** store wall-clock times with a time zone. A series keeps its wall-clock time when
  clocks change. A time that occurs twice means the first one; a time that does not exist moves
  forward by the length of the gap.

## Days that do not exist

30 Esfand, 29 February or the 31st: each series says what happens in a month without that day.

| Policy                     | Result                                    |
| -------------------------- | ----------------------------------------- |
| `last-valid-day` (default) | Last day of that month                    |
| `next-valid-day`           | First day of the next month               |
| `skip`                     | No occurrence; it does not use up a count |

## Several weekdays

A weekly series can list weekdays; the weekday of its start is always one of them. Every occurrence is
one step. The rule stores the first day of the week, because "every other week" depends on it: a week
that begins on Saturday groups the days differently from one that begins on Monday.

## A weekday of the month

`position` replaces the day of the anchor in a monthly or yearly series: 1 to 5 for "the first Monday", -1 for "the last
one", counted in the calendar of the series. The form offers what the first day is, so nothing has to be typed. A month
without a fifth such weekday has no occurrence and does not use up a count.

## Changing one occurrence

A series lists removed occurrences by step number, not by date, because a date can change with a lunar
correction. To change one occurrence, the app removes that step and creates a single event. Changing
the rule or the start of a series renumbers its steps, so removed occurrences are forgotten then.

## Birthdays and anniversaries

`person` marks a yearly all-day series as a birthday or an anniversary. Its anchor is the date of birth in the calendar
in which it is celebrated, so the step of an occurrence is the age. Everything that works for a series works here, too.

- The title is the name only. Labels such as "Birthday of Sara (34)" are made where a title is shown or exported
  (`apps/web/src/people/titles.ts`), so they follow the language.
- `yearKnown: false` means that the year of the anchor is only the last one that has this day. No age is shown then.
- `group` is one of the ids `family`, `relatives`, `friends` and `colleagues`, which are translated, or the name that the
  user gave to an own group. A group exists as long as somebody is in it; renaming it changes its events.
- The numbers about a group (`apps/web/src/people/model.ts`) count completed years in the main calendar and leave out
  everybody without a year.

## Entry in one sentence

`apps/web/src/quick/parse.ts` takes days, times, lengths and repetitions out of a sentence; what is left is the title. It
knows the words of all three languages at once and works without a connection.

- Nothing is stored unseen: the understood day and time appear while typing. Without a day, the form opens.
- "At 5" means the afternoon, because hardly anybody plans something for five in the morning. "5 Uhr", "05:00" and "5 am"
  stay as they are.
- What has several meanings is not guessed: 3/4 is another day in every country, so it stays in the title.

## Reminders

A reminder is a number of minutes before the start. An all-day event starts at 00:00 where the user is,
so a negative number means a time on the day itself.

A web app without a server cannot remind when it is closed: browsers have no dependable way to schedule
a notification. Rojan therefore checks while it is open, in any tab, and shows missed reminders on the
next start. The interface says so. How it works:

- `remindedUntil` in the `device` store is the time up to which reminders were handled. Reading it,
  moving it forward and storing what is due happen in one transaction, so that several tabs neither
  repeat nor lose a reminder.
- A due reminder stays open in the app until the user dismisses it, for a week at most, and only the
  newest one per event is kept. This works without permission for notifications.
- Notifications show the title and the time, but neither place nor notes. The app asks for permission
  when the user adds a reminder.
- Open reminders belong to the device and are not part of a backup.

## Validation

`checkEvent` accepts data of any shape and returns either a clean event or a problem. Input, stored
records and backups all go through it.

## Text from another app

`apps/web/src/into/`: a text that is shared with Rojan opens a dialog with what the quick entry finds in it, line by line. The
user chooses an event or a task and sees the filled form; nothing is stored before. The whole text goes to the notes,
unless the title says it all. An open form stays in front, and the dialog waits. A link made with Rojan opens what is in it.

- **Android app:** `ACTION_SEND` with `text/plain`; `FilesPlugin.java` hands over at most 20,000 characters.
- **Installed website on Android:** `share_target` of the web manifest. The text is in the address, which the service worker
  answers on the device, and the page removes it at once. Only if the service worker is missing, for example because the
  browser has deleted it, would the server of the website see that address.
- The iPhone offers no installed website in its list for sharing.

## Backup

A JSON file with format name, schema version, events, categories, deletions and settings. It is encrypted only
if the user sets a password, see [several devices](synchronization.md). A
file is read completely or not at all: one invalid entry rejects it, and so does a newer schema version.
Version 2 (app 0.3) added weekdays and reminders; version 1 is still read.
Version 3 (app 0.18) added persons; a backup without them is still written as version 2, so that older apps can read it.
Version 4 (app 0.18) is a file with a password; what is inside has one of the other versions.
Version 5 (app 0.19) added the weekday of the month, and is only used if an event has one.
Versions 6 (app 0.22) and 7 (app 0.23) added [tasks](tasks.md), version 8 (app 0.24) the diary of [Ramadan](ramadan.md).
The user sees the effect before restoring. "Add" never deletes anything and keeps the newer version of
an event; "Replace" restores the exact state. Both can be undone.

### Reminder and automatic backup

`apps/web/src/backup/last-backup.ts` remembers on the device when the last backup was made. The start page suggests one
if at least ten entries have changed and the last backup is 30 days ago (without any: the oldest entry 14 days).

The Android app can write backups without asking (`BackupFolderPlugin.java`, `use-auto-backup.ts`). The user picks a folder
with the dialog of Android, which grants access to this folder only. A backup is written 20 seconds after a change and
when the user leaves the app, if the data differs from the last one. It is always a new file, so a failure damages no
older one. Then the last file of each of the seven newest days with a backup stays, and the others of this device
are removed. Nothing is written if the app is empty or an entry is unreadable, because that would push out the good files. The
files have no password. If writing fails, the start page and the settings say so.

## Not supported yet

Rules such as "the last working day of the month".

## Sharing an event as a link

`apps/web/src/share/` puts one event into an address such as `https://rojan.1irani.com/de/event/#…`: title, days, time, series,
place and notes as JSON in Base64. There is no server. Browsers do not send what is behind the `#`, so the website never sees the
event; the messenger that carries the link does.

- Category, group and reminders stay at home, and so do the notes of a birthday.
- Notes, and then the place, are left out if the address would be longer than 2000 characters. The app says so.
- The page checks the event like one from a file (`checkEvent`), shows it and stores it only after a click. It gets a new ID; the
  same event is recognised by its content. Later changes do not travel.
- The language of the address is the one of the sender. It counts only for visitors without settings.
- A group of birthdays (`share/people-link.ts`) uses the same address with `k: 'people'` and a short list, so that a family
  fits into 2000 characters. Notes and reminders are left out. Somebody counts as known if name, kind, calendar, day and month
  are the same; the year does not count, because not everybody knows it.
- On Android, the app opens these addresses. Android trusts this because of `apps/web/public/.well-known/assetlinks.json`, which
  names the certificate of the published APK. **If the app gets another signing key, for example from Google Play, its certificate
  has to be added there.**
- **One way to share:** `ShareButton` opens `ShareDialog` with the services of `services.ts` that the user has chosen (`shareWith` in
  the settings; without a choice, WhatsApp, Telegram and email on the website, and all installed ones in the Android app), the list of the system and the link to copy. Only services that
  take a long address with its `#` are offered: Viber cuts it, Facebook drops the end, and Rubika and Signal have no address for it.
  Nothing is loaded from a service; its address opens only after a click. The marks are in `logos.ts`.
- On an iPhone, an app on the home screen has a storage of its own, and links open in Safari. So a link can also be pasted, under
  "Other calendars" in the settings.
