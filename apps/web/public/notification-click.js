// Part of the service worker: a click on a reminder brings the app to the front.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(([client]) => (client ? client.focus() : self.clients.openWindow('./#day'))),
  );
});
