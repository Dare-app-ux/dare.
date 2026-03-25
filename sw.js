// dare. — Service Worker
// Gère le cache offline et les notifications push
// GitHub Pages le sert automatiquement depuis la racine du repo

const CACHE_NAME = 'dare-v1';
const CACHED_URLS = ['/', '/index.html', '/app.html', '/manifest.json', '/sw.js'];

// ── Installation : mise en cache des fichiers principaux ──
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CACHED_URLS))
      .then(() => self.skipWaiting())
  );
});

// ── Activation : supprime les vieux caches ──
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => clients.claim())
  );
});

// ── Fetch : sert depuis le cache si dispo, sinon réseau ──
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request)
      .then(cached => cached || fetch(e.request).then(res => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
        return res;
      }))
      .catch(() => caches.match('/app.html'))
  );
});

// ── Notifications push ──
// En prod le serveur envoie une notif push à une heure aléatoire entre 8h et 21h
self.addEventListener('push', e => {
  const data = e.data ? e.data.json() : {};
  e.waitUntil(
    self.registration.showNotification(data.title || '⚡ Nouveau défi dare. !', {
      body: data.body || 'Ton défi du jour est arrivé. Tu as 4h pour le relever.',
      icon: '/manifest.json',
      badge: '/manifest.json',
      tag: 'dare-defi',
      renotify: true,
      vibrate: [200, 100, 200],
      data: { url: '/app.html' },
      actions: [
        { action: 'open', title: '🎯 Voir le défi' },
        { action: 'later', title: 'Plus tard' }
      ]
    })
  );
});

// ── Clic sur la notification ──
self.addEventListener('notificationclick', e => {
  e.notification.close();
  if (e.action === 'later') return;
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      const existing = list.find(c => c.url.includes('app.html'));
      if (existing) return existing.focus();
      return clients.openWindow('/app.html');
    })
  );
});
