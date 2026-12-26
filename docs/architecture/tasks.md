# Tasks

`apps/web/src/tasks/`; the records are checked in `packages/event-engine` (`checkTask`, `checkTaskList`).

- **A task** has a title and, if wanted, a day, a time, one reminder, notes, a list and a checklist of up to 100 items. The
  checklist is part of its task and not a record of its own. **A list** has only a name; if it is deleted, its tasks stay.
- **Stored** in tables of their own (`tasks`, `lists`), next to the events. A backup with tasks has version 6, so that older
  versions refuse it instead of losing the tasks. A backup without tasks stays readable for them.
- **Exchange between devices:** the later version of a task counts, and so does a later deletion. Unlike events, nobody is asked,
  because tasks change often. Two devices that tick different items of the same checklist keep only the later one.
- **In the calendar:** `taskEvents` turns open tasks with a day into events with the ID `task:…`. All views, the reminders and the
  widgets take them like events. They are never stored, exported or searched in this form.
- **One line:** `readTask` uses the parser of the quick entry for events. If the text names several days, it stays as it is, because
  tasks do not last for days.
- **Saved texts** (`phrases`, a table and part of the backup like lists): every title and every item is remembered with its last
  use, once regardless of case, up to 500. `PhraseInput` offers them while typing. A deleted one stays deleted on all devices.
- **Templates** (`templates`, a table and part of the backup) hold a title and the texts of the items. Keeping one with the same
  title replaces it. A task that begins with one is independent of it.
- **Sharing** (`share/task-link.ts`) uses the address of shared events, with `k: 'tasks'` in the data. The link holds a copy of one
  task, or of a list with its open tasks, without reminders. If it gets too long, the notes are left out first, then the last
  tasks, and the form says so. What arrives is checked like a file, and stored only when the person agrees.
  Whoever gets a list again adds only what is new (`newTasks`).
- **Repeating tasks** have the same rule as events (`recurrence`), and `due` is always its first day. Ticking one off moves both to
  the next day that is not in the past (`nextOf`), so missed days are not made up for. A copy without a rule stays in the
  list of what is done. Its ID holds the day, so that two devices leave only one, and only the latest 30 are kept. Views and
  reminders know the days to come. A backup with such a task has schema version 7.
- The checklist for Nowruz stays on its page, because its days follow from the year.
