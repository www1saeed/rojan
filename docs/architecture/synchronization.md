# Synchronization

Not part of version 0.1. Fixed points for later:

- Optional and off by default; the app stays fully usable without it.
- A `SyncProvider` interface separates providers from the event model.
- Deletions leave tombstones; conflicts are shown and never overwritten silently.
- No client secret in the web app. Whether Google's OAuth flow works without a server has to be
  checked before milestone 5 starts.
