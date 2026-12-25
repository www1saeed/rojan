# iran-calendar-data

Holidays and occasions of the Iranian calendar, each with its sources, and conversion between Solar
Hijri (Jalali), Gregorian and Lunar Hijri dates. No dependencies, works offline, in browsers and Node.js.
It is the calendar behind [Rojan](https://github.com/www1saeed/rojan).

```sh
npm install iran-calendar-data
```

## Use

```ts
import { createIranCalendar } from 'iran-calendar-data';

const { engine, events } = createIranCalendar();

const nowruz = { calendar: 'solar-hijri', year: 1406, month: 1, day: 1 } as const;
engine.convert(nowruz, 'gregorian'); // { calendar: 'gregorian', year: 2027, month: 3, day: 21 }

// Days are Julian Day Numbers, so that they mean the same in every calendar.
const day = engine.toDayNumber(nowruz);
for (const { event } of events.on(day)) {
  console.log(event.title.en, event.isHoliday, event.isOfficial);
}

// All public holidays of a year
const last = engine.toDayNumber({ calendar: 'solar-hijri', year: 1406, month: 12, day: 29 });
const holidays = events.between(day, last).filter(({ event }) => event.isHoliday);
```

`civilDateAt(new Date(), 'Asia/Tehran')` returns today's date in a time zone. Titles are in Persian
(`fa`), English (`en`) and German (`de`). ES modules only, with TypeScript types.

## What the data covers

- **Holidays and occasions: solar years 1405 and 1406** (March 2026 to March 2028). For other days,
  `events.covers(day)` is `false`, and there are only holidays on a fixed solar day, from the first year for
  which we have a source. Later ones are marked as `expected`. Holidays of the lunar calendar are missing.
- **Conversion: solar years 1200 to 1500.** Outside, the engine throws `UnsupportedDateError`.
- **Lunar months** follow the official calendars from Shawwal 1447 to Ramadan 1449. Other months are
  calculated and can be a day or two off. `status` tells them apart: `official`, `provisional` or
  `calculated`.

## How reliable it is

- `isOfficial` is `true` only if the official calendar of 1405 or 1406 names the occasion. We read copies of
  these calendars on news sites and could not compare them with the originals.
- Everything else comes from secondary sources, such as Wikipedia, and is unconfirmed. This includes
  most international, Christian and ancient Iranian days.
- `sourceIds` refers to `bundledData.sources`. How we work is in the
  [notes on data sources](https://github.com/www1saeed/rojan/blob/main/docs/data-sources/README.md).

This is not an official publication. Do not rely on it alone for legal or religious deadlines.

## Versions

Until 1.0, a new minor version can change the interface. Corrected or added data comes as a patch
version, so dates can change with it.

## Licence

MIT, see `LICENSE`. Parts of the data come from `persian-holidays` (MIT), see `THIRD_PARTY_NOTICES.txt`.
