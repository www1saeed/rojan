# Browser extension

`apps/extension` is a small program of its own. It shares the calendar engine, the data and the texts with the website,
but no storage: an extension cannot see what the website has saved, so personal events are not shown.

- **Popup** (`popup.html`): today, its occasions and the next public holidays, a converter and settings.
- **Icon** (`src/background.ts`): shows the day of the month, and all dates on hover. It is renewed at midnight in the
  chosen time zone. A second alarm every 30 minutes notices when the time zone of the device or its clock has changed.
- **Settings** (`src/storage.ts`): kept with the permission `storage`, in this browser only. They are separate from those
  of the website.
- **Browsers**: the code is the same for all. Only the manifest differs: Firefox names its background script in another
  way. Edge uses the package for Chrome.
- **Manifest** (`src/manifest.ts`): written by the build, together with the names for the stores in `_locales`.
- **Privacy**: everything is inside the package. There are no requests to a server and no access to websites.

## Try it

```sh
pnpm --filter @rojan/extension build
```

Open `chrome://extensions` or `edge://extensions`, turn on the developer mode, choose "Load unpacked" and select
`apps/extension/dist/chrome`.

In Firefox, open `about:debugging#/runtime/this-firefox`, choose "Load Temporary Add-on" and select
`apps/extension/dist/firefox/manifest.json`. It is gone after a restart.

How to put it into the stores is in [extension-release.md](../development/extension-release.md).

## Tests

`pnpm test:extension` loads the build into Chromium. `chrome://extensions` tells the tests the address of the popup.
