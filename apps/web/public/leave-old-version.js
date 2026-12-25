// Part of the service worker. Up to 0.13, the website was one page with relative files. Its service
// worker answers the addresses of today with that page, which stays empty there, so nobody could
// accept the new version. Only then, the new version takes over at once and loads the page again.
const isPage = ({ url }) => /\/(fa|de|en)\//.test(new URL(url).pathname);

/** Only the old version kept the start page; today, it is app.html. */
const hasOldVersion = async () => {
  for (const name of await self.caches.keys()) {
    const cache = await self.caches.open(name);
    const kept = await cache.keys();
    if (kept.some(({ url }) => new URL(url).pathname.endsWith('/index.html'))) return true;
  }
  return false;
};
const openPages = async () => {
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  return windows.filter(isPage);
};

let emptyPages = [];
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      if (!(await hasOldVersion())) return;
      emptyPages = await openPages();
      if (emptyPages.length > 0) await self.skipWaiting();
    })(),
  );
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      if (emptyPages.length === 0) return;
      await self.clients.claim();
      // Without waiting: the page is loaded only after this has ended.
      for (const page of await openPages()) void page.navigate(page.url);
    })(),
  );
});
