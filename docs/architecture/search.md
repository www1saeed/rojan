# One search for everything

`apps/web/src/find/`. The searches in the agenda and in the list of occasions stay: they show all details of their own kind.

- **Day:** `findDay` uses the parser of the quick entry. It only counts if the text holds a date and nothing else.
- **Events and birthdays:** `searchEvents`, as in the agenda. Events of phone calendars are not searched.
- **Tasks:** title, notes, checklist and the name of the list.
- **Occasions:** each once, at its next time within 800 days, also those of groups hidden in the settings.
- **Pages:** title and description in all three languages, so that "Ostern" also leads to the page in English.

Nothing leaves the device. The last text is kept only until the app is closed.

With six less used views, the header shows them as icons on every screen. Below 30rem, the converter is not in the header, but
on the start page and in the search.
