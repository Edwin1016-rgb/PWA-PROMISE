// ============================================================
//  ShopPay - Service Worker
//  Propósito: Cache de recursos para funcionamiento offline
// ============================================================

const CACHE_NAME = 'shoppay-v1.0.0';
const STATIC_ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './manifest.json',
  './icons/icon-192x192.png',
  './icons/icon-512x512.png'
];

// ── INSTALL: Pre-cachear recursos estáticos ──────────────────
self.addEventListener('install', event => {
  console.log('[SW] Instalando Service Worker v1.0.0...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('[SW] Cacheando recursos estáticos...');
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => {
        console.log('[SW] Instalación completa. Forzando activación...');
        return self.skipWaiting();
      })
      .catch(err => console.error('[SW] Error en instalación:', err))
  );
});

// ── ACTIVATE: Limpiar caches antiguos ───────────────────────
self.addEventListener('activate', event => {
  console.log('[SW] Activando Service Worker...');
  event.waitUntil(
    caches.keys()
      .then(cacheNames => Promise.all(
        cacheNames
          .filter(name => name !== CACHE_NAME)
          .map(name => {
            console.log('[SW] Eliminando cache obsoleto:', name);
            return caches.delete(name);
          })
      ))
      .then(() => {
        console.log('[SW] Service Worker activo y controlando clientes.');
        return self.clients.claim();
      })
  );
});

// ── FETCH: Estrategia Cache-First con Network Fallback ───────
self.addEventListener('fetch', event => {
  // Solo interceptar peticiones GET
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request)
      .then(cachedResponse => {
        if (cachedResponse) {
          // Recurso encontrado en cache
          return cachedResponse;
        }

        // No está en cache: intentar red
        return fetch(event.request)
          .then(networkResponse => {
            // Guardar en cache para uso futuro
            if (networkResponse && networkResponse.status === 200) {
              const responseClone = networkResponse.clone();
              caches.open(CACHE_NAME).then(cache => {
                cache.put(event.request, responseClone);
              });
            }
            return networkResponse;
          })
          .catch(() => {
            // Sin red y sin cache: respuesta offline genérica
            if (event.request.destination === 'document') {
              return caches.match('./index.html');
            }
          });
      })
  );
});

// ── SYNC: Background Sync para pagos pendientes ─────────────
self.addEventListener('sync', event => {
  if (event.tag === 'sync-payment') {
    console.log('[SW] Intentando sincronizar pago pendiente...');
    event.waitUntil(syncPendingPayment());
  }
});

async function syncPendingPayment() {
  try {
    const clients = await self.clients.matchAll();
    clients.forEach(client => {
      client.postMessage({
        type: 'SYNC_PAYMENT',
        message: 'Conexión restaurada. Reintentando pago pendiente...'
      });
    });
  } catch (err) {
    console.error('[SW] Error en syncPendingPayment:', err);
  }
}

// ── PUSH: Notificaciones push ────────────────────────────────
self.addEventListener('push', event => {
  const data = event.data ? event.data.json() : {};
  const options = {
    body: data.body || 'Actualización de tu compra en ShopPay',
    icon: './icons/icon-192x192.png',
    badge: './icons/icon-72x72.png',
    vibrate: [200, 100, 200],
    data: { url: data.url || './' }
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'ShopPay', options)
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    clients.openWindow(event.notification.data.url)
  );
});
