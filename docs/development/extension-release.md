# Putting the extension into the stores

The accounts, their fees and the submission are up to the owner of the project. Nothing here is published automatically.

## Packages

```sh
pnpm --filter @rojan/extension run package
```

This writes two files to `apps/extension/dist`: `rojan-<version>-chrome.zip` for Chrome and Edge, and
`rojan-<version>-firefox.zip` for Firefox. The version is the one in `apps/extension/package.json`; a store accepts each
version only once.

`node scripts/store-images.mjs` in `apps/extension` draws the pictures in `apps/extension/store` again: two with
1280 × 800 pixels for each language, and `tile.png` with 440 × 280 for Chrome.

## Stores

| Store            | Where to submit                                       | File    |
| ---------------- | ----------------------------------------------------- | ------- |
| Chrome Web Store | https://chrome.google.com/webstore/devconsole         | chrome  |
| Edge Add-ons     | https://partner.microsoft.com/dashboard/microsoftedge | chrome  |
| Firefox Add-ons  | https://addons.mozilla.org/developers/addon/submit/   | firefox |

- **Category**: tools or productivity.
- **Privacy policy**: `https://rojan.1irani.com/en/about/`. Release the website first, because the paragraph about the
  extension is new in the same version.
- **Collected data**: none.
- **Remote code**: none. Everything is in the package.

### Answers for the review

- **Single purpose**: shows and converts dates in the Solar Hijri, Gregorian and Lunar Hijri calendars.
- **`storage`**: keeps the settings, such as language and calendar, in this browser.
- **`alarms`**: renews the day on the icon at midnight.
- **Source code for Firefox**: the package is minified, so Mozilla asks for the source. Upload the archive of the release
  tag from GitHub with this note:

  > Node.js 24 and pnpm (the version is in package.json). Run `pnpm install --frozen-lockfile` and then
  > `pnpm --filter @rojan/extension run package`. The result is in apps/extension/dist/firefox. The two warnings about
  > innerHTML come from the unmodified library React; the extension does not use it.

## Texts

The name and the short description are in `src/manifest.ts`. This is the long description.

### English

> One click shows today in the Solar Hijri (Shamsi), Gregorian and Lunar Hijri calendars.
>
> • The day of the month is on the icon.
> • The occasions of today and the next public holidays in Iran.
> • Convert a date and copy it.
> • In English, Persian and German, light and dark.
>
> Rojan works offline, collects nothing and cannot read the websites you visit. The dates of lunar months in the future
> can still change by a day or two; they are marked.

### Deutsch

> Ein Klick zeigt das heutige Datum in Solar-Hidschri (Schamsi), Gregorianisch und Lunar-Hidschri.
>
> • Der Tag des Monats steht im Symbol.
> • Anlässe von heute und die nächsten Feiertage im Iran.
> • Datum umrechnen und kopieren.
> • Auf Deutsch, Persisch und Englisch, hell und dunkel.
>
> Rojan funktioniert offline, sammelt nichts und kann besuchte Websites nicht lesen. Künftige Daten nach dem Mond können
> sich noch um ein bis zwei Tage verschieben; sie sind markiert.

### فارسی

> با یک کلیک، تاریخ امروز را به شمسی، میلادی و قمری ببینید.
>
> • روز ماه روی نماد افزونه
> • مناسبت‌های امروز و تعطیلات رسمی بعدی ایران
> • تبدیل و کپی تاریخ
> • به فارسی، انگلیسی و آلمانی، روشن و تیره
>
> روژان بدون اینترنت کار می‌کند، چیزی جمع‌آوری نمی‌کند و به وب‌سایت‌هایی که می‌بینید دسترسی ندارد. تاریخ‌های قمری آینده
> ممکن است یک یا دو روز جابه‌جا شوند؛ این تاریخ‌ها علامت دارند.

## Before submitting

- `pnpm test:extension` for Chromium.
- `pnpm dlx addons-linter apps/extension/dist/firefox`, the same check as in the store of Firefox.
- Load both builds by hand, as described in [extension.md](../architecture/extension.md), and look at the popup and the
  icon.
