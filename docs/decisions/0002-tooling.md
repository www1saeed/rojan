# ADR 0002: Tooling

Status: accepted for 0.1

- TypeScript 6 instead of 7: `typescript-eslint` does not support version 7 yet.
- pnpm refuses package versions that were published only hours ago. Pick a slightly older version
  instead of adding an exception.
- No state, routing, date or i18n library: the built-in means are sufficient.
- Vazirmatn (SIL Open Font License) is bundled, so that Persian text looks the same offline.
