# Calendar domain

## Day numbers

Every conversion goes through the Julian Day Number, an integer per civil day. No time and no time
zone is involved, so a time zone cannot shift a date. `civilDateAt` is the only function that turns
an instant into a calendar day.

## Solar Hijri

Officially, 1 Farvardin is the day whose noon in Tehran follows the March equinox. The engine uses
the 33-year cycle, which reproduces this rule for a limited span only. The supported range is
therefore **1200–1500** (March 1821 to March 2122); other dates raise `UnsupportedDateError`.

The reference tests compare every new year in this range with an independent astronomical calculation
(Meeus, chapter 27), and every single day with Unicode ICU. Known limit: in 1309 (March 1930) the
equinox fell within seconds of noon in Tehran. The calculation cannot decide that year on its own;
there the test only confirms agreement with ICU. The solar calendar has been the civil calendar of
Iran since 1304 (1925), so earlier dates are a projection.

## Lunar Hijri: policy "iran"

1. A month listed in `data/lunar-hijri/iran-months.json` takes precedence (`official` or
   `provisional`, with its source).
2. Any other month comes from the tabular calendar (civil epoch, leap years 2, 5, 7, 10, 13, 16, 18,
   21, 24, 26, 29) and is `calculated`.
3. If an announced month does not line up with its calculated neighbours, those are moved by the
   smallest amount that keeps all months at 29 or 30 days. They remain `calculated`. Without this,
   days would be skipped or doubled. Contradictory records raise `CalendarDataError`.

Corrections are always records, never changes to the formula. The status of a lunar date carries over
to occasions on that date and is shown in the user interface.

Solar Hijri and Gregorian dates have no status, because they do not depend on announcements.

## Explanations in the app

The page "How Rojan calculates" (`apps/web/src/science`) explains the rules with drawings. It reads
its dates from the engine. Positions of the sun and the moon come from
`@rojan/calendar-core/astronomy` (Meeus, chapters 25, 27, 47 and 49, shortened). This module is only
for tests and explanations and never decides about a date. The reference tests compare it with times
published by the US Naval Observatory: new moons within three minutes, sunrise, noon and sunset
within about a minute. The tests of the page check that what it claims is true for every supported
year, for example that the shown leap rule agrees with the engine.

## History in the app

The page "A history of the calendar" (`apps/web/src/history`) has the same frame. Its events and dates
follow Encyclopaedia Iranica; where the encyclopedia contradicts itself, the page says so. Pictures are in
the public domain or were released under CC0; `history/images/index.ts` names the origin of each. They
are not loaded in advance: the website keeps a picture once it has been shown, the Android app
contains all of them.

The chapter about the lunar calendar shows the calculated calendar of the astronomers with its cycle of 30 years. It is
compared with the civil Islamic calendar of Unicode and is only for explanation; the app itself uses the announced
months (`history/lunar/model.ts`).

The Chinese calendar exists only in this page, not in the calendar engine. Its months are calculated and were
compared with the tables of the Hong Kong Observatory for 1901 to 2100. Five of 2461 months differed,
always within minutes of midnight; there the tables count (`history/chinese/model.ts`).

Easter is calculated for western and orthodox churches and by the sky. The tests compare it with the lists of the
US Census Bureau and the World Council of Churches (`history/easter/model.test.ts`).

The Maya calendar uses the correlation 584283 (Goodman, Martínez, Thompson). The tests compare it with the examples of
the Penn Museum and of Kennett and others (`history/maya/model.test.ts`).

## Adding months

A day that does not exist in the target month becomes its last day (31 Shahrivar + 1 month =
30 Mehr). Recurring events will get an explicit choice of strategy instead.
