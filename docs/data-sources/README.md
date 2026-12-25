# Data sources

`data/sources/sources.json` is the machine-readable list. `authority` is `primary` for the body that
sets or publishes the information, otherwise `secondary`.

## Status on 2026-12-24

| Data                          | Source                                                          | Status                                        |
| ----------------------------- | --------------------------------------------------------------- | --------------------------------------------- |
| Public holidays               | Official calendars of 1405 and 1406, Wikipedia                  | **Confirmed**                                 |
| Other occasions               | Official calendars, `persian-holidays` (MIT), Persian Wikipedia | Mostly confirmed, see `isOfficial`            |
| Lunar months of 1405 and 1406 | Official calendars                                              | **Official**, Ramadan and Shawwal provisional |

### Cities

`data/cities/cities.json` comes from [GeoNames](https://www.geonames.org) (CC BY 4.0) as of 2026-12-24;
`scripts/cities.mjs` builds it. It has every place in Iran from 1,000 inhabitants and all seats of counties,
in Germany, Austria and Switzerland from 20,000, elsewhere capitals and cities from 100,000. Where a place
in Iran has several Persian names, the script takes the one closest to the Latin name; three are corrected
by hand. Other English and German spellings are kept for the search. The app names the source in the settings.

### Prayer times

They are calculated on the device by [adhan](https://github.com/batoulapps/adhan-js) (MIT) with the angles
of the Institute of Geophysics, University of Tehran. We could not compare them with a table of the
institute itself. The tables of badesaba.ir and bahesab.ir for Tehran, Mashhad and Zahedan differ by at
most one minute. The times are therefore labelled as calculated.

### The official calendars of 1405 and 1406

The occasions are approved by the Public Culture Council, and the calendar is compiled by the Calendar
Center of the University of Tehran. We read the final versions from copies on news sites and could not
compare them with the originals. They state no terms of use, so only facts were taken.

- An entry is marked as official if one of the calendars names the occasion on that day. `sourceIds`
  says which. Entries that only the calendar of 1406 has are shown in 1405 too, because rules have no
  year.
- The main table and the appendix (provinces, professions, minor events) count alike.
- A row does not say whether a day follows the solar, the lunar or the Gregorian calendar. The two years
  together do, except between solar and Gregorian, and for the few days that only 1406 has.
- Entries from the table of trades and professions, and similar days, have the category `professional`.
- Months: Shawwal 1447 to Ramadan 1449. Shawwal 1449 starts on 8 Esfand 1406, but its length is unknown,
  so it has no record and is still labelled as calculated.
- Ramadan and Shawwal are provisional, because in Iran a sighting of the moon can still move them. That
  is our caution; the documents say nothing about it.
- The nights of Qadr are on 18, 20 and 22 Ramadan, as in the calendar: the days on whose evening they
  begin. The secondary sources have them on 19, 21 and 23.

- Quds Day (last Friday of Ramadan) and the carpet washing of Mashhad-e Ardehal (second Friday of Mehr)
  follow a weekday, as the calendars say themselves.
- Honouring Neighbours Day is on 25 Esfand 1405 and 24 Esfand 1406. The calendars give no rule. The last
  Tuesday of the year fits both and is **our conclusion**; check it against the calendar of 1407.

Holidays on a fixed solar day are shown in other years too, from `since` on. The years come from the laws
that the article of the Persian Wikipedia on holidays lists, not from the laws themselves:

- 1347: a decision of the government of 16 Esfand 1346 and its circular name 1, 2 and 13 Farvardin. Older rules are not known to us.
- 1359: the law of 8 Tir 1359 names 29 Esfand to 4 Farvardin, 12 and 13 Farvardin, 15 Khordad and 22 Bahman.
  Days before 8 Tir start in 1360. So 30 Esfand is a holiday in leap years; 1405 and 1406 have none, so no
  official calendar here confirms it.
- 1369: the first anniversary of 14 Khordad 1368. We found no date of the law.
- 29 Esfand was removed in Mordad 1378 and restored in Aban 1378, so it was a holiday every year.

Holidays of the lunar calendar are left out, because their dates in other years are only calculated.

Left out or open:

- Purely historical events, and the beginning of weeks and decades.
- 9 Esfand 1406 is a holiday for two reasons: the day after Eid al-Fitr, and an anniversary of 1404.
  Whether the second one makes 9 Esfand a holiday in other years is open.
- On 20 Jumada II the calendars name Women's Day only, not Mother's Day.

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
entries that an official calendar confirms were added and marked.

### International and Christian days

Many of these days move, so their rules name a weekday or a distance from Easter (see
[data model](../architecture/data-model.md)). Rules and dates were checked in the English Wikipedia and
in a second source: the German Wikipedia or the organisation behind the day. They are not occasions of
the official Iranian calendar and stay unconfirmed, except Christmas and those it names.

- Easter is calculated for the western and the Orthodox churches. Other Christian days follow western
  custom, unless the title says otherwise. Local churches may celebrate on other days.
- Mother's Day and Father's Day have many dates worldwide. The second Sunday of May and the third Sunday
  of June are the most common ones; in Germany, Father's Day is Ascension Day.
- Safer Internet Day is left out, because its sources describe the rule differently.
- Chaharshanbe Suri is shown on the last Tuesday of the year, on whose evening it is celebrated.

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

## Adding the moment of a new year

The first page of each official calendar announces it to the second, in the official time of Iran. Add it to
`data/new-year/iran.json` in universal time, then continue with step 3 above. Other years are calculated and shown to the
minute only: the calculation was 32 seconds off for 1405 and 3 seconds for 1406.
