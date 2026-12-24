# Rojan · روژان

An offline-first calendar for Persian (Solar Hijri), Gregorian and Islamic (Lunar Hijri) dates.
No account, no server, no tracking.

**Version 0.5** contains month, week and day views, personal and repeating events with reminders, an
agenda, a list of occasions, a date converter, backups, and import and export of calendar files (.ics),
in Persian, English and German. For what comes next, see the [roadmap](docs/roadmap.md).

Limits to know about:

- Personal events are stored **in this browser only**, unencrypted. Save a backup regularly.
- Reminders work only **while the app is open**, because there is no server. Missed ones appear on the
  next start.
- Lunar dates follow the official calendar in the solar year 1406 only. All others are **calculated**
  and labelled as such. They can differ from the official Iranian date by a day or two.
- Holidays and occasions cover the solar years 1405–1406. The official calendar of 1406 confirms the
  holidays, but **not every occasion**. See [data sources](docs/data-sources/README.md).

## Development

```sh
corepack enable
pnpm install
pnpm dev
```

More in [docs/development/setup.md](docs/development/setup.md).
