# Rojan · روژان

An offline-first calendar for Persian (Solar Hijri), Gregorian and Islamic (Lunar Hijri) dates.
No account, no server, no tracking.

**Version 0.22** contains year, month, week and day views, personal and repeating events with reminders, an
agenda, events typed as one sentence, birthdays with groups, greeting cards, a list of occasions, a date and age calculator, explanations of how the calendars are calculated, backups,
and import and export of calendar files (.ics), in Persian, English and German. A
[browser extension](docs/architecture/extension.md) shows today and converts dates. A page counts down to Nowruz,
calendars can be printed, and the public holidays of Iran can be subscribed to. For what comes next, see the [roadmap](docs/roadmap.md).

Limits to know about:

- Personal events are stored **on this device only**, unencrypted. Save a backup regularly.
- On the website, reminders work only **while it is open**, because there is no server. Missed ones appear
  on the next start. The [Android app](docs/architecture/android.md) also reminds while it is closed.
- Lunar dates follow the official calendar in the solar years 1405 and 1406. All others are
  **calculated** and labelled as such. They can differ from the official Iranian date by a day or two.
- Holidays and occasions cover the solar years 1405–1406. In other years, only holidays on a fixed solar day are
  shown, for the future as expected. The official calendars confirm the
  holidays, but **not every occasion**. See [data sources](docs/data-sources/README.md).

## Development

```sh
corepack enable
pnpm install
pnpm dev
```

More in [docs/development/setup.md](docs/development/setup.md).

## Licence

The calendar is under the [MIT licence](packages/iran-calendar-data/LICENSE): `packages/calendar-core`,
`packages/calendar-data`, `packages/iran-calendar-data` and `data`. It is meant to be used elsewhere as the
npm package [`iran-calendar-data`](packages/iran-calendar-data/README.md). The app and the other packages
have no licence yet. The list of cities in `data/cities` comes from
[GeoNames](https://www.geonames.org) and is under CC BY 4.0.
