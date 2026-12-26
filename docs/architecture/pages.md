# Addresses and pages of the website

The views of the own calendar (month, week, day, agenda, settings) are behind a `#`, because they say nothing to
others. Everything that is the same for everyone has a real address in each language: `/de/history/easter/`,
`/en/converter/`. `/` is the Persian start page, `/de/` and `/en/` are the others. `src/pages/addresses.ts` knows all
of them; links are made with `to(target, locale)` and never written by hand. The Android app consists of one file, so
there `to` returns `#history/easter`. Old links with `#` are changed to the new address when they are opened.

## Language

A public page is shown in the language of its address. This does not change the settings: a visitor whose calendar is
in English sees it in English again after a German page. A new visitor keeps the language of the first address.

## Pages without JavaScript

`pnpm build` first builds the app, then `src/pages/write.tsx`, and runs it. It renders every page with the same
components as the app and writes:

- `index.html` per address: the text, title, description, canonical address, the other languages (`hreflang`), a
  preview for shared links and structured data (schema.org),
- `index.md` per address: the same text as Markdown,
- `sitemap.xml`, `robots.txt`, `llms.txt`, `llms-full.txt`, `404.html`,
- `app.html`: the empty page. The service worker answers every address with it, so that all of them open offline and
  no text in another language appears for a moment.

The service worker of 0.13 and before answers the new addresses with its own start page, which stays empty there.
`public/leave-old-version.js` lets the new version take over at once in this one case.

In a browser, the app loads the needed part first and then replaces the written text, so nothing disappears. The values
for "today" in these files are from the day of the build.

A new chapter only has to be added to `chapters.ts` and `texts.ts` of its book. `e2e/pages.spec.ts` checks all pages
without JavaScript.

## Years

The view `#year` belongs to the calendar of the user. The pages `calendar/1405/` and `calendar/1406/` are for
everyone: they always show the Persian year with all public holidays. `CALENDAR_YEARS` in
`apps/web/src/pages/addresses.ts` lists them, and a test fails if a year with official data has no page.
