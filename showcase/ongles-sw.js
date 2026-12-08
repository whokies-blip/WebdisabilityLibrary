// Service worker of the "Stop nail biting" demo: only used to show notifications where the
// page itself may not (Chrome on Android). Clicking a notification brings the page back.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const page = list.find((c) => c.url.includes('ongles')) || list[0];
    return page ? page.focus() : self.clients.openWindow('ongles.html');
  }));
});
