# Data sources

`data/sources/sources.json` is the machine-readable list. `authority` is `primary` for the body that
sets or publishes the information, otherwise `secondary`.

## Status on 2026-12-24

| Data                  | Source                        | Status                                   |
| --------------------- | ----------------------------- | ---------------------------------------- |
| Public holidays       | Persian and English Wikipedia | Secondary, consistent, **not confirmed** |
| Official lunar months | none                          | **Missing**; lunar dates are calculated  |

Tried without success:

- **Calendar Center, Institute of Geophysics, University of Tehran** (`calendar.ut.ac.ir`): behind a
  browser check. Someone has to open it by hand and check the terms of use.
- **Majlis Research Center** (`rc.majlis.ir`, laws 99002, 93111, 93217, 93237, 796840, 1014070):
  answered with server errors. These are the laws that define the holidays.

Not used: `time.ir` and data sets derived from it (rights unclear), and
`persian-calendar/calendar` (GPL).

One point needs particular care: according to Persian Wikipedia, one amendment of 1378 removed
29 Esfand from the holidays and a later law of the same year restored it.

## Confirming a holiday

1. Add the law to `sources.json` with `authority: "primary"`.
2. Add its ID to `sourceIds` of the holiday and set `isOfficial` to `true`.
3. Raise `DATA_VERSION` in `scripts/calendar-data.mjs`, run `pnpm data:manifest` and
   `pnpm data:validate`, and note the change in `CHANGELOG.md`.

## Adding an official lunar month

Add it to `data/lunar-hijri/iran-months.json`, then continue with step 3 above. The numbers here are
placeholders, not real data:

```json
{
  "year": 1400,
  "month": 1,
  "start": { "year": 2000, "month": 1, "day": 1 },
  "length": 30,
  "status": "official",
  "sourceId": "id-of-a-primary-source"
}
```

Use `provisional` for months announced in advance and still subject to a sighting of the moon.
