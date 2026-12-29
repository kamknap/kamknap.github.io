// Gra zapisuje się w telefonie, więc otwiera się od razu. Po każdej zmianie plików podnieś numer.
const V = 'sen-1';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', ...['ui', 'art', 'bot', 'engine', 'game', 'net', 'sfx', 'model'].map(f => `js/${f}.js`),
  ...['alegreya-sans-latin-500', 'alegreya-sans-latin-700', 'alegreya-sans-latin-ext-500', 'alegreya-sans-latin-ext-700', 'elsie-latin-900', 'elsie-latin-ext-900', 'elsie-swash-caps-latin-900', 'elsie-swash-caps-latin-ext-900'].map(f => `fonts/${f}-normal.woff2`),
  'icons/180.png', 'icons/192.png', 'icons/512.png', 'icons/512m.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('sen-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
