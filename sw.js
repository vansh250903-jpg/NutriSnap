// Caches the app shell so NutriSnap opens offline. Bump VERSION whenever you change any file.
const VERSION = 'nutrisnap-v1';
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'db.js', 'foods.js', 'nutrition.js', 'ai.js',
  'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));

// Cache first for shell files; everything else (including the AI endpoint) goes to the network.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async cache =>
    (await cache.match(e.request, { ignoreSearch: true })) || fetch(e.request)));
});
