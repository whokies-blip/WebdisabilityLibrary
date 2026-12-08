// Service worker of the habit demos (nail biting, face touching): only used to show
// notifications where the page itself may not (Chrome on Android). A click brings the page back.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = e.notification.data?.url || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const page = list.find((c) => new URL(c.url).pathname === url) || list[0];
    return page ? page.focus() : self.clients.openWindow(url);
  }));
});
