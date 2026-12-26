# The checklist before Nowruz

On the page about Nowruz (`apps/web/src/nowruz/list.ts`, `Checklist.tsx`).

- **Suggestions** have a day that is counted from 1 Farvardin; the wood is for the day before Chaharshanbe Suri. The page says
  that the days are only suggestions. What somebody does not need can be hidden.
- **Own items** have no day.
- **Stored** in the settings as `nowruzList`, so the list is in the backup. The ticks belong to one Persian year; for the next
  one, they are gone, while own and hidden items stay.
- **Reminders** are normal all-day events of the user, at nine o'clock, with an ID per year and item. Ticking off an item leaves
  its event as it is.
- **The start page** shows the progress next to the countdown.
