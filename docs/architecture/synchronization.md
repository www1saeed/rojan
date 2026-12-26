# Data on several devices

There is no synchronization yet. Since app 0.18, a backup can bring two devices together by hand.

## Bringing two devices together

`packages/event-engine/src/exchange.ts` compares the data of this device with a backup from another one.

- **Deletions** leave the ID and the time in `deletions`, on the device and in a backup, and nothing else of the event.
  The store adds them to every change (`withDeletions`) and forgets one when its event comes back, for example by
  undo. The event then gets the current time, because another device may have learned of the deletion.
- **Every difference is shown.** Two versions do not tell whether one was made without knowing the other, so the app does
  not guess: the user sees both sides of each event that differs, with the later one chosen in advance.
- **A choice against the later version** gets the current time. The other device then follows it at its next exchange, and
  both end up with the same data. A test goes through the combinations.
- An event that was deleted here after its last change in the file stays deleted. The preview tells how many there are.
- Categories have no time. A deleted one goes away unless an event still needs it; names and colors stay as they are here.
- Settings and open reminders are not compared.

The two other ways to restore remain: "add what is missing" never deletes, and "replace" restores exactly.

## Backup with a password

`apps/web/src/backup/locked.ts` uses what browsers have built in: the key comes from the password by PBKDF2 (SHA-256,
600,000 rounds, random salt), the content is encrypted and protected against changes by AES-256-GCM. Only the time at which
the file was made is readable. The password is not stored anywhere, so a forgotten one cannot be recovered; the app says so
before it saves. Older apps answer that the file comes from a newer version.

## Fixed points for a synchronization

- Optional and off by default; the app stays fully usable without it.
- A `SyncProvider` interface separates providers from the event model.
- Deletions and conflicts are handled as above, and nothing is overwritten silently.
- No client secret in the web app. Whether Google's OAuth flow works without a server has to be checked first.
