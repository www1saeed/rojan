# Data model

Date types are in `packages/calendar-core/src/types.ts`, event types in
`packages/calendar-data/src/index.ts`, JSON schemas in `data/schema/`.

## Deviations from the specification

- **Movable days have rules too.** `{ calendar, month, weekday, from, offset? }` is the first such weekday
  on day `from` or later (1 = first, 8 = second of the month) or the `"last"` one; 0 is Sunday.
  `{ easter: "western" | "orthodox", offset }` counts days from Easter Sunday.
- **Holidays are rules, not dates.** `rule: { calendar, month, day | "last" }` replaces one file per
  year. The date in a given year follows from the engine, so a new official lunar month moves all its
  holidays at once.
- **`title` is translated** (`fa`, `en`, `de`).
- **`sourceIds` is a list**, because an entry can be supported by several sources.
- **`isOfficial`** means "confirmed by a primary source", and the validation enforces it. The
  primary sources are the official calendars of 1405 and 1406.

## Manifest

`data/manifest.json` holds the data version, schema version, covered years and SHA-256 checksums.
`pnpm data:validate` checks schemas, duplicate IDs, unknown sources, impossible days and checksums.
Holiday rules apply only to the covered years. Outside them, the app says that it has no data instead
of showing an empty calendar.
