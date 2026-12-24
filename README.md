# Rojan · روژان

An offline-first calendar for Persian (Solar Hijri), Gregorian and Islamic (Lunar Hijri) dates.
No account, no server, no tracking.

**Version 0.1** contains month, week and day views, a list of occasions, a date converter and
settings, in Persian, English and German. Personal events follow in the next release; see the
[roadmap](docs/roadmap.md).

Two limits to know about:

- Lunar dates are **calculated** and labelled as such. They can differ from the official Iranian
  date by a day or two, because no official month data could be included yet.
- Holidays cover the solar years 1405–1406 and come from **secondary sources**. They are not
  officially confirmed. See [data sources](docs/data-sources/README.md).

## Development

```sh
corepack enable
pnpm install
pnpm dev
```

More in [docs/development/setup.md](docs/development/setup.md).
