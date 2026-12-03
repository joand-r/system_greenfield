/* Service worker de Greenfield: recibe avisos push y permite instalar la app (no guarda nada en caché) */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

/* Necesario para que Chrome ofrezca "Instalar app"; no intercepta nada, todo pasa directo a la red */
self.addEventListener('fetch', () => {});

self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch { d = { titulo: 'Greenfield', mensaje: event.data ? event.data.text() : '' }; }
  event.waitUntil(
    self.registration.showNotification(d.titulo || 'Greenfield', {
      body: d.mensaje || '',
      icon: '/icons/icon-192.png',
      badge: '/icons/badge-96.png',
      tag: d.tipo || 'greenfield',
      renotify: true,
      data: { ruta: d.ruta || '/' },
    }),
  );
});

/* Al tocar el aviso: si la app ya está abierta, la lleva a la pantalla; si no, la abre */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.ruta) || '/', self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((lista) => {
      for (const c of lista) {
        if ('focus' in c) { c.navigate(url).catch(() => undefined); return c.focus(); }
      }
      return self.clients.openWindow(url);
    }),
  );
});
