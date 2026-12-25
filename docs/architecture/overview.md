# Architecture overview

```
data/ (JSON) ──> calendar-data ──> calendar-core
                      ▲                 ▲
apps/web ─────────────┴── localization ─┤
    ├──────────────────── event-engine ─┤
    └── ical ─────────────────┴─────────┘
```

| Package                | Responsibility                                                      |
| ---------------------- | ------------------------------------------------------------------- |
| `@rojan/calendar-core` | Date types, conversion, arithmetic, weeks. No data, no dependencies |
| `@rojan/calendar-data` | Bundled data; turns holiday rules into occasions on concrete days   |
| `iran-calendar-data`   | Both of the above as one package for npm; the app does not use it   |
| `@rojan/event-engine`  | Personal events, repetition, reminders, validation, backup format   |
| `@rojan/ical`          | Reads and writes calendar files (.ics)                              |
| `@rojan/localization`  | Texts, month and weekday names, digits, date formats                |
| `@rojan/web`           | React user interface, settings, service worker                      |

Rules:

- Only `calendar-core` converts dates. User interface code asks the engine.
- Packages below `packages/` use no React, DOM, storage or Node APIs. ESLint enforces this.
- Packages are consumed as TypeScript source; Vite bundles them. They have no build step of their own.
- Name, colours and store texts live in `config/brand.json`.
- User interface texts live in `packages/localization/src/messages.ts` only. The one exception are the
  long texts of the explanations in `apps/web/src/science`: they are next to their chapter and are
  loaded only with that page.

The specification proposes more packages. They are added when there is code for them; see
[ADR 0001](../decisions/0001-package-structure.md).
