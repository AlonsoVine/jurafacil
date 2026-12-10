// Service worker: caché para usar la app sin conexión. Sube VERSION al publicar cambios.
const VERSION = 'jf-2';
const CORE = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/i18n.js', 'js/config.js', 'js/analytics.js',
  'data/ccse.json', 'data/dele.json', 'manifest.webmanifest', 'privacidad.html',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
  'es/', 'en/', 'fr/', 'ar/', 'ur/'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
const timeout = (ms) => new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // red primero (máx. 4 s), caché si no hay conexión
  e.respondWith(Promise.race([fetch(e.request), timeout(4000)]).then((r) => {
    if (r.ok && r.status === 200) { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)).catch(() => {}); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) =>
    r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
