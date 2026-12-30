/* Service worker de Greenfield:
   · guarda la app en el celular para que abra sin internet,
   · envía solas las solicitudes que se guardaron sin conexión (cola en IndexedDB),
   · recibe avisos push. */

const BUILD = '__BUILD__';
const PRECACHE = /*__PRECACHE__*/ [];
const C_ASSETS = 'gf-assets';
const C_SHELL = 'gf-shell';

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const assets = await caches.open(C_ASSETS);
      const shell = await caches.open(C_SHELL);
      await Promise.allSettled(
        PRECACHE.map(async (url) => {
          if (url.startsWith('/assets/')) {
            if (!(await assets.match(url))) await assets.add(url);
          } else {
            await shell.add(new Request(url, { cache: 'reload' }));
          }
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const nombre of await caches.keys()) {
        if (nombre !== C_ASSETS && nombre !== C_SHELL) await caches.delete(nombre);
      }
      if (PRECACHE.length) {
        const assets = await caches.open(C_ASSETS);
        const guardados = await assets.keys();
        if (guardados.length > PRECACHE.length * 2) {
          for (const req of guardados) {
            const ruta = new URL(req.url).pathname;
            if (!PRECACHE.includes(ruta)) await assets.delete(req);
          }
        }
      }
      await self.clients.claim();
    })(),
  );
});

const conTiempo = (promesa, ms) =>
  new Promise((resolver, rechazar) => {
    const reloj = setTimeout(() => rechazar(new Error('TIMEOUT')), ms);
    promesa.then(
      (v) => {
        clearTimeout(reloj);
        resolver(v);
      },
      (e) => {
        clearTimeout(reloj);
        rechazar(e);
      },
    );
  });

async function navegar(req) {
  const shell = await caches.open(C_SHELL);
  try {
    const r = await conTiempo(fetch(req), 4000);
    if (r.ok && (r.headers.get('content-type') || '').includes('text/html')) shell.put('/', r.clone());
    return r;
  } catch (e) {
    const guardada = await shell.match('/');
    if (guardada) return guardada;
    throw e;
  }
}

const esPagina = (r) => (r.headers.get('content-type') || '').includes('text/html');

async function primeroCache(req) {
  const cache = await caches.open(C_ASSETS);
  const guardada = await cache.match(req);
  if (guardada && !esPagina(guardada)) return guardada;
  if (guardada) await cache.delete(req);
  const r = await fetch(req);
  if (r.ok && !esPagina(r)) cache.put(req, r.clone());
  return r;
}

async function conActualizacion(event, req) {
  const cache = await caches.open(C_SHELL);
  const guardada = await cache.match(req);
  const red = fetch(req)
    .then((r) => {
      if (r.ok) cache.put(req, r.clone());
      return r;
    })
    .catch(() => null);
  if (guardada) {
    event.waitUntil(red);
    return guardada;
  }
  return (await red) || Response.error();
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const ruta = url.pathname;
  if (ruta === '/sw.js' || ruta.startsWith('/api/') || ruta.startsWith('/videos/') || ruta.startsWith('/documentos/'))
    return;
  if (req.mode === 'navigate') {
    event.respondWith(navegar(req));
  } else if (ruta.startsWith('/assets/')) {
    event.respondWith(primeroCache(req));
  } else if (/\.(png|jpe?g|svg|webp|ico|woff2?|webmanifest)$/i.test(ruta)) {
    event.respondWith(conActualizacion(event, req));
  }
});

/* ── Cola de envíos sin conexión ── */

const BD = 'greenfield-offline';

const abrirBd = () =>
  new Promise((resolver, rechazar) => {
    const p = indexedDB.open(BD, 1);
    p.onupgradeneeded = () => {
      const db = p.result;
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv', { keyPath: 'clave' });
      if (!db.objectStoreNames.contains('cola')) db.createObjectStore('cola', { keyPath: 'id' });
    };
    p.onsuccess = () => resolver(p.result);
    p.onerror = () => rechazar(p.error);
  });

async function operar(tienda, modo, accion) {
  const db = await abrirBd();
  return new Promise((resolver, rechazar) => {
    const tx = db.transaction(tienda, modo);
    const pedido = accion(tx.objectStore(tienda));
    tx.oncomplete = () => {
      db.close();
      resolver(pedido.result);
    };
    tx.onerror = tx.onabort = () => {
      db.close();
      rechazar(tx.error);
    };
  });
}

const leerSesion = async () => (await operar('kv', 'readonly', (s) => s.get('sesion')))?.valor || null;
const leerCola = () => operar('cola', 'readonly', (s) => s.getAll());
const guardarItem = (item) => operar('cola', 'readwrite', (s) => s.put(item));
const borrarItem = (id) => operar('cola', 'readwrite', (s) => s.delete(id));

const textoError = (cuerpo) => {
  const m = cuerpo && cuerpo.message;
  return Array.isArray(m) ? m.join(' · ') : typeof m === 'string' ? m : '';
};

async function enviarItem(item, sesion) {
  const control = new AbortController();
  const reloj = setTimeout(() => control.abort(), 90000);
  try {
    const base = new URL(sesion.apiUrl || '/api', self.location.origin).href.replace(/\/$/, '');
    return await fetch(`${base}/mi-vehiculo/vehiculos/${item.activoId}/solicitudes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sesion.token}`,
        'Idempotency-Key': item.id,
      },
      body: JSON.stringify({ ...item.datos, creada_offline_en: item.creadaEn }),
      signal: control.signal,
    });
  } finally {
    clearTimeout(reloj);
  }
}

async function avisar(res) {
  const canal = new BroadcastChannel('gf-cola');
  canal.postMessage({
    tipo: 'cambio',
    enviadas: res.enviadas.length,
    errores: res.errores.map((i) => ({ placa: i.placa, motivo: i.error })),
    sesion: res.sesion,
  });
  canal.close();
  const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  if (ventanas.some((c) => c.visibilityState === 'visible')) return;
  try {
    if (res.enviadas.length) {
      const placas = res.enviadas.map((i) => i.placa).join(', ');
      await self.registration.showNotification('Solicitud enviada', {
        body: `Tu solicitud de mantenimiento (${placas}) llegó al operador.`,
        icon: '/icons/icon-192.png',
        badge: '/icons/badge-96.png',
        tag: 'gf-cola',
        data: { ruta: '/admin/panel/mi-vehiculo' },
      });
    } else if (res.errores.length) {
      await self.registration.showNotification('Solicitud con problema', {
        body: `${res.errores[0].placa}: ${res.errores[0].error}`,
        icon: '/icons/icon-192.png',
        badge: '/icons/badge-96.png',
        tag: 'gf-cola',
        data: { ruta: '/admin/panel/mi-vehiculo' },
      });
    }
  } catch {}
}

async function vaciarCola(sesionPagina) {
  const res = { enviadas: [], errores: [], reintentar: false, sesion: false };
  const pendientes = (await leerCola())
    .filter((i) => i.estado !== 'ERROR')
    .sort((a, b) => (a.creadaEn < b.creadaEn ? -1 : 1));
  if (!pendientes.length) return res;
  const sesion = sesionPagina || (await leerSesion());
  if (!sesion || !sesion.token) {
    res.sesion = true;
    return res;
  }
  for (const item of pendientes) {
    if (item.usuarioId !== sesion.usuarioId) continue;
    await guardarItem({ ...item, estado: 'ENVIANDO' });
    try {
      const r = await enviarItem(item, sesion);
      if (r.ok) {
        await borrarItem(item.id);
        res.enviadas.push(item);
        continue;
      }
      const cuerpo = await r.json().catch(() => null);
      if (r.status === 401) {
        await guardarItem({ ...item, estado: 'PENDIENTE' });
        res.sesion = true;
        break;
      }
      if (r.status === 408 || r.status === 429 || r.status >= 500) {
        await guardarItem({ ...item, estado: 'PENDIENTE', intentos: item.intentos + 1 });
        res.reintentar = true;
        break;
      }
      const error = {
        ...item,
        estado: 'ERROR',
        intentos: item.intentos + 1,
        error: textoError(cuerpo) || 'No se pudo enviar la solicitud',
      };
      await guardarItem(error);
      res.errores.push(error);
    } catch {
      await guardarItem({ ...item, estado: 'PENDIENTE', intentos: item.intentos + 1 });
      res.reintentar = true;
      break;
    }
  }
  await avisar(res);
  return res;
}

let enCurso = null;
function enviarCola(sesionPagina) {
  if (!enCurso)
    enCurso = vaciarCola(sesionPagina).finally(() => {
      enCurso = null;
    });
  return enCurso;
}

self.addEventListener('message', (event) => {
  const d = event.data || {};
  if (d.tipo === 'flush') event.waitUntil(enviarCola(d.sesion).catch(() => null));
});

self.addEventListener('periodicsync', (event) => {
  if (event.tag !== 'gf-cola') return;
  event.waitUntil(enviarCola().catch(() => null));
});

self.addEventListener('sync', (event) => {
  if (event.tag !== 'gf-cola') return;
  event.waitUntil(
    enviarCola().then((r) => {
      if (r.reintentar) throw new Error('reintentar');
    }),
  );
});

/* ── Avisos push ── */

self.addEventListener('push', (event) => {
  let d = {};
  try {
    d = event.data ? event.data.json() : {};
  } catch {
    d = { titulo: 'Greenfield', mensaje: event.data ? event.data.text() : '' };
  }
  event.waitUntil(
    Promise.all([
      self.registration.showNotification(d.titulo || 'Greenfield', {
        body: d.mensaje || '',
        icon: '/icons/icon-192.png',
        badge: '/icons/badge-96.png',
        tag: d.tipo || 'greenfield',
        renotify: true,
        data: { ruta: d.ruta || '/' },
      }),
      enviarCola().catch(() => null),
    ]),
  );
});

/* Al tocar el aviso: si la app ya está abierta, la lleva a la pantalla; si no, la abre */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.ruta) || '/', self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((lista) => {
      for (const c of lista) {
        if ('focus' in c) {
          c.navigate(url).catch(() => undefined);
          return c.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
