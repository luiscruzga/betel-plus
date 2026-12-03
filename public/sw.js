/* Service worker de Betel+: recibe Web Push y abre la sección correcta al tocar la notificación. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (e) {
    payload = { title: 'Betel+', body: event.data ? event.data.text() : '' };
  }
  const title = payload.title || 'Betel+';
  event.waitUntil(
    self.registration.showNotification(title, {
      body: payload.body || '',
      tag: payload.id || undefined,
      icon: '/icon-192.png',
      badge: '/badge-72.png',
      data: payload.data || {},
    }),
  );
});

const routes = { grade: '/notas', annotation: '/hoja-de-vida', tardy: '/atrasos', message: '/comunicaciones', event: '/calendario', system: '/notificaciones' };

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const path = routes[data.kind] || '/notificaciones';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.postMessage({ type: 'betelplus:notification-click', data });
          return client.focus();
        }
      }
      return self.clients.openWindow(path);
    }),
  );
});
