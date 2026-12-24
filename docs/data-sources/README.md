# Data sources

`data/sources/sources.json` is the machine-readable list. `authority` is `primary` for the body that
sets or publishes the information, otherwise `secondary`.

## Status on 2026-12-24

| Data                 | Source                                                              | Status                                        |
| -------------------- | ------------------------------------------------------------------- | --------------------------------------------- |
| Public holidays      | Official calendar 1406, Wikipedia                                   | **Confirmed** for 1406                        |
| Other occasions      | Official calendar 1406, `persian-holidays` (MIT), Persian Wikipedia | Partly confirmed, see `isOfficial`            |
| Lunar months of 1406 | Official calendar 1406                                              | **Official**, Ramadan and Shawwal provisional |
| Lunar months of 1405 | none                                                                | **Missing**; dates are calculated             |

### The official calendar of 1406

The occasions are approved by the Public Culture Council, and the calendar is compiled by the Calendar
Center of the University of Tehran. We read the final version (1405-08-20) from the copy of a news site
and could not compare it with the original. It states no terms of use, so only facts were taken.

- An entry is marked as official if the calendar names every part of its title on that day.
- One year cannot show whether a day follows the solar or the lunar calendar if both share a row, as on
  21 Tir and 7 Safar. That choice comes from the secondary sources. A calendar of another year settles it.
- The main table and the appendix (provinces, professions, minor events) count alike.
- Months: Shawwal 1448 to Ramadan 1449. The start of 1 Shawwal 1448 follows from 1 Farvardin 1406 being
  12 Shawwal. Shawwal 1449 starts on 8 Esfand, but its length is unknown, so it has no record and is
  still labelled as calculated.
- Ramadan and Shawwal are provisional, because in Iran a sighting of the moon can still move them. That
  is our caution; the document says nothing about it.
- The nights of Qadr are on 18, 20 and 22 Ramadan, as in the calendar: the days on whose evening they
  begin. The secondary sources have them on 19, 21 and 23.

Known differences that are **not** resolved:

- 9 Esfand is a holiday for two reasons: the day after Eid al-Fitr, and an anniversary of 1404. Whether
  the second one makes 9 Esfand a holiday in other years is open.
- The calendar has a "Day of Villages" on 15 Mehr and a "Day of Nomads" on 29 Ordibehesht. The app has
  both on 15 Mehr. On 20 Mehr it names crisis management instead of disaster risk reduction.
- On 20 Jumada II it names Women's Day only, not Mother's Day.
- About 110 days of the calendar are not in the app, many of them for professions.

Tried without success:

- **Calendar Center, Institute of Geophysics, University of Tehran** (`calendar.ut.ac.ir`): behind a
  browser check. Someone has to open it by hand and check the terms of use.
- **Majlis Research Center** (`rc.majlis.ir`, laws 99002, 93111, 93217, 93237, 796840, 1014070):
  answered with server errors. These are the laws that define the holidays.

Not used: `time.ir` and data sets derived from it (rights unclear), and
`persian-calendar/calendar` (GPL).

One point needs particular care: according to Persian Wikipedia, one amendment of 1378 removed
29 Esfand from the holidays and a later law of the same year restored it.

## Occasions

`data/occasions/iran/occasions.json` started from the npm package `persian-holidays` 2.5.0 (MIT, notice
in `apps/web/public/licenses/`). The package names no source per entry. An entry was therefore taken
only if Persian Wikipedia supports it for the same day:

- as an occasion in the article about that day or in the article about calendar occasions, or
- for the family of the Prophet, as a birth, death or marriage on that day.

Everything else is in [open-occasions.md](open-occasions.md). Titles and translations are our own
wording. The two sources may share an origin, so these two alone never make an entry official. Later,
entries that the official calendar of 1406 confirms were added and marked.

### Adding an occasion

1. Add it to `occasions.json` with a primary source, or with at least two entries in `sourceIds`. Holidays go into
   `holidays.json`.
2. Remove it from `open-occasions.md` and continue with step 3 of the next section.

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
