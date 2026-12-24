# Data model

Date types are in `packages/calendar-core/src/types.ts`, event types in
`packages/calendar-data/src/index.ts`, JSON schemas in `data/schema/`.

## Deviations from the specification

- **Holidays are rules, not dates.** `rule: { calendar, month, day | "last" }` replaces one file per
  year. The date in a given year follows from the engine, so a new official lunar month moves all its
  holidays at once.
- **`title` is translated** (`fa`, `en`, `de`).
- **`sourceIds` is a list**, because an entry can be supported by several sources.
- **`isOfficial`** means "confirmed by a primary source", and the validation enforces it. The
  only primary source so far covers 1406; the rules are assumed to hold for 1405 as well.

## Manifest

`data/manifest.json` holds the data version, schema version, covered years and SHA-256 checksums.
`pnpm data:validate` checks schemas, duplicate IDs, unknown sources, impossible days and checksums.
Holiday rules apply only to the covered years. Outside them, the app says that it has no data instead
of showing an empty calendar.
