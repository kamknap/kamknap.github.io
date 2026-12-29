// Cała gra trafia do pamięci telefonu, więc działa też w trybie samolotowym.
const V = 'husky-kicia-7';
const FILES = ['./', 'index.html', 'style.css', 'ui.js', 'art.js', 'engine.js', 'board.js', 'bot.js', 'game.js', 'net.js', 'sfx.js', 'snd/hau.mp3', 'snd/hauhau.mp3', 'snd/pudel.mp3', 'snd/wyje.mp3', 'snd/warczy.mp3', 'snd/skomle.mp3', 'snd/diabel.mp3', 'lib/qrcode.js', 'lib/jsqr.js', 'lib/bodoni-moda-latin-wght-italic.woff2', 'lib/bodoni-moda-latin-ext-wght-italic.woff2', 'lib/jost-latin-wght-normal.woff2', 'lib/jost-latin-ext-wght-normal.woff2', 'manifest.webmanifest', 'icons/180.png', 'icons/192.png', 'icons/512.png', 'icons/512m.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('husky-kicia-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
