# Android app

`apps/android` wraps the web app with Capacitor. The ID is `com.www1irani.rojan` and must never change:
Android would treat the app as a different one.

- **One code base.** `@platform` stands for `apps/web/src/platform/web.ts` or `android.ts`; Vite picks one
  when it builds (`--mode android`). Everything that differs goes through this interface.
- **No internet permission.** The app contains all files and cannot send anything. Links open in the
  browser. There is no service worker; a new version comes as a new APK.
- **Approximate location.** Only when the user asks for prayer times at the own location. `LocationPlugin.java`
  reads it once; the page rounds it to about a kilometre and keeps it in the settings.
  The name of the city comes from the list in the app (`nearestCity`); nothing is asked on the internet.
- **Maps.** `geo:` links with the text of the place, so every map app that supports them is offered. Rojan
  itself looks nothing up.
- **Calendars of the phone.** `DeviceCalendarPlugin.java` reads the occurrences that Android calculates, for
  the calendars the user has chosen, and reports changes. Nothing is stored: these events are not part of
  backups, reminders or the widget. The choice is kept outside the settings, because the IDs belong to one
  device. Whether a calendar is in step with its server is up to the app that owns it.
- **Copies in those calendars.** `packages/ical/src/rows.ts` turns an event into rows with the rules of the
  calendar files. Series after the solar or lunar calendar become single events for five years. The rows carry
  the ID of the event (`CUSTOM_APP_URI`), so Rojan finds, updates and hides them without a list of its own.
  `copy-plan.ts` updates rows in place, so that guests stay, and so do occurrences that were moved or deleted
  there. For series written as single events, a log on the device (`copy-log.ts`) remembers what was written.
  A copy that has lost its mark, for example on a new phone, is hidden if title and time are the same, but
  Rojan can no longer update it. Copies have no reminders, because Rojan reminds already. Changes made in the
  other calendar do not come back.
- **No cloud copy.** Android would otherwise copy personal events to the account of the user. Moving
  directly to a new device stays possible from Android 12 on.
- **Storage:** personal data is in SQLite, one table per kind with an ID and the record as JSON.
  `DatabasePlugin.java` only runs statements; tables and logic are in `apps/web/src/storage/sqlite.ts`. The
  tests run the same cases against IndexedDB and SQLite (with `node:sqlite` in place of the plugin).
  A damaged database is kept and reported, not replaced by an empty one. Settings stay in `localStorage`. An own plugin of 100 lines replaces a library that would bring its own
  encrypted SQLite.
- **Reminders:** whenever events change or the app comes to the front, it hands the next 200 reminders of
  the coming year to Android as exact alarms. They appear when the app is closed and after a restart of the
  device. Limits: after a forced stop, Android drops them until the app is opened; so does the battery
  saving of some makers. After the start of the
  device, `MissedReminders.java` shows what was due while it was off. What was due while the app was stopped
  by force appears when it is opened: from Android 15 on as a notification, before that inside the app. If the time zone changes, all-day reminders follow when the app is opened.
  Without permission for notifications, reminders appear inside the app, as on the website.
- **Prayer times:** `apps/web/src/prayer-alerts.ts` plans 60 days with finished texts, and a last one that asks
  to open the app. `PrayerAlerts.java` gives Android only the next alarm; each one sets the one after it. The
  plan, the azan file and what was put off are in the storage that is readable before the first unlock, and
  not in cloud backups, because the plan contains the place. After a forced stop, nothing appears until the
  app is opened.
- **Alarm:** `AlarmService.java` rings as a foreground service of the type `systemExempted`, which Android allows
  to apps with exact alarms. It stops after 5 minutes, an azan at its end. During a phone call it only
  vibrates. Without the permission for notifications it does not ring, because nobody could stop it. The
  azan is a file of the user or, without one, the recording that the settings name.
  `res/raw/azan_shia.ogg`, the default: recited by Saeed Hatamzadeh-Varmazyar,
  [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:AzaanMaahur.ogg), published by him as own work under CC BY-SA 4.0;
  the app names him and the license (SHA-1 `2f6cd3bc6110a77c4f21abad33f4c0986467aebc`). `res/raw/azan_sunni.mp3`: "The Adhan", recited by Aaqib Azeez,
  [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3), published by
  the uploader as own work under CC0. Both files are unchanged (SHA-1 `971bced4b0bf6067358afc78cac6e9d219226c19`).
- **Saving power:** if Android restricts the app in the background, or the phone comes from a maker known for
  stricter rules, the settings for prayer times say so and open the battery page of Rojan. The app does not
  ask for the exemption itself: Google Play allows that permission only to few kinds of apps.
- **Whole screen:** Google Play lets only apps for alarms and calls use `USE_FULL_SCREEN_INTENT` from the
  start and asks for a declaration. Without it, the alarm is a notification with sound, and the settings of
  Rojan lead to the switch of Android.
- **Sharing:** only installed messengers appear, in the settings too, and links and cards go straight to them. Android shows an app only
  those apps that its manifest names (`queries`), so a new service needs an entry there and in `share/services.ts`; a test compares both.
  The names come from the files with which the services claim their addresses (`assetlinks.json`), that of Eitaa from Bazaar.
- **Files:** `FilesPlugin.java` saves and shares backups and calendar files with the dialogs of Android, so
  the app needs no permission for storage. Opening uses the file field of the page.
  Another app can hand over a calendar file as well; the page shows the same preview, and nothing is stored
  before the user agrees. Backups are the same
  as on the website and work in both directions; this is how events move from the browser to the app.
- **Backup folder:** `BackupFolderPlugin.java` writes to a folder that the user picks once, see
  [personal events](personal-events.md). It touches only files whose names start with `rojan-auto-`.
- **Widget:** the app writes finished texts for the next 400 days to a private file
  (`apps/web/src/widget.ts`); `RojanWidget.java` only picks the day and the event. So there is one
  calendar calculation. When the days run out, the widget asks to open the app. Events are written to the
  file only if the user has chosen to show them, and so are prayer times, without the name of the place. A
  small widget shows only the next one. The widget draws itself again at midnight, at prayer times, when an event
  ends and when the clock or the time zone changes, without waking the device. `MonthWidget.java` shows the
  whole month from the same file (`widget-months.ts`). If the user shows events, it has dots, or on a low
  widget underlined numbers, and never a title.
- **Ticking off without the app:** `TaskWidget.java` shows the open tasks of today and earlier, from the same file
  (`widget-tasks.ts`; a repeating task has its coming days there). The reminders of tasks have the buttons "Done" and
  "In an hour" (`ReminderActions.java`). Only the app knows what "done" means for a repeating task, so `TickedTasks.java`
  just remembers what was ticked off and takes the reminders of that day away. As soon as the app is visible, it stores
  that with the moment of the tap (`tasks/ticked.ts`). Until then, another tap in the widget opens the task again and
  brings its reminders back.
- **Patched plugin:** `@capacitor/local-notifications` opens the app for every button. The patch in `patches/` sends
  buttons whose ID begins with `background:` to `ReminderActions` instead. With a new version of the plugin, pnpm
  refuses to install until the patch is made again with `pnpm patch`.
- **Back button:** closes the dialog, then goes back through the views, then leaves the app.
- **Versions:** the version of `apps/android/package.json` is the name; `versionCode` follows from it, as
  major · 10000 + minor · 100 + patch.
- Android 8 (API 26) and later.

## Building

Needs Java 21 and the Android SDK.

```sh
pnpm --filter @rojan/android apk
```

For a signed APK, see [Releasing the Android app](../development/android-release.md). The result is `apps/android/android/app/build/outputs/apk/debug/app-debug.apk`. CI builds the same file for
every change and keeps it for 14 days.

`apps/android/android` is generated by Capacitor, then edited. The files that `cap sync` writes are in its
`.gitignore`, except the two Gradle files that list the plugins.

## Printing

A web view cannot print by itself, so `PrinterPlugin` opens the print window of Android. The sheets are the same as
on the website (`apps/web/src/print`): all sizes follow the width of the sheet, so the preview is what is printed.
