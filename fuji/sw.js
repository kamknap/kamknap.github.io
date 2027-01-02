// Aplikacja otwiera się też bez zasięgu. Po każdej zmianie plików podnieś numer.
const V = 'fuji-3';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', ...['ui', 'data', 'engine', 'photo', 'gemini'].map(f => `js/${f}.js`), 'fonts/archivo-latin.woff2', 'fonts/archivo-latin-ext.woff2', 'icons/180.png', 'icons/192.png', 'icons/512.png', 'icons/512m.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('fuji-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
