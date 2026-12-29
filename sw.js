// Erst aus dem Netz laden, ohne Netz aus dem Speicher: so kommen Updates an und offline geht trotzdem.
const CACHE = 'lernapp-v11';
const FILES = ['./', 'index.html', 'styles.css', 'manifest.webmanifest',
  'js/pictures.js', 'js/davinci.js', 'js/ki.js', 'js/tools.js', 'js/creative.js', 'js/extras.js', 'js/werkstatt.js', 'js/mehr.js', 'js/spiel.js', 'js/level.js', 'js/profi.js', 'js/profi2.js', 'js/befehle.js', 'js/ai.js', 'js/profil.js', 'js/shop.js', 'js/sync.js', 'js/app.js', 'icons/icon-192.png', 'icons/icon-512.png',
  'clips/dv1.mp4', 'clips/dv3.mp4', 'clips/dv7.mp4', 'clips/dv8.mp4', 'clips/dv9.mp4'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('lernapp-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request)
    .then(res => {
      if (res.status === 200) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return res;
    })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
