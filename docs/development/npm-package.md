# The npm package

`packages/iran-calendar-data` bundles `calendar-core`, `calendar-data` and the files in `data/` into one
package without dependencies. The app uses the same sources directly, so both always agree.

`pnpm test:package` builds and packs it, installs the archive in an empty folder, and runs the example of
its README from TypeScript and JavaScript.

## Publishing

Publishing is done by hand, and a published version cannot be changed or reused.

1. Raise `version` in `packages/iran-calendar-data/package.json` and add an entry to its `CHANGELOG.md`.
   Changed data is a patch; a changed interface is a minor version until 1.0. The version is independent
   of the app.
2. Merge to `main` and check it out.
3. Sign in once with `npm login`.
4. Run `pnpm --filter iran-calendar-data publish`. Build and test run first.
