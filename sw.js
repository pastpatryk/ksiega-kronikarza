// Komplet plików w pamięci podręcznej. Nowa wersja czeka, aż użytkownik ją włączy.
const VERSION = 'ksiega-13';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'js/app.js', 'js/rules.js', 'js/coach.js', 'js/content.js', 'js/store.js', 'js/icons.js', 'js/medallions.js', 'js/text.js', 'js/music.js', 'img/zegar-dzien.webp', 'img/zegar-noc.webp', 'img/papier.webp', 'img/zegar-godzina.webp', 'img/zegar-minuta.webp', 'img/zegar-os.webp', 'img/zegar-wskazowka.webp',
  'fonts/fonts.css', 'fonts/CormorantGaramond-latin.woff2', 'fonts/CormorantGaramond-latin-ext.woff2', 'fonts/Eczar-latin.woff2', 'fonts/Eczar-latin-ext.woff2',
  'fonts/Inter-latin.woff2', 'fonts/Inter-latin-ext.woff2', 'fonts/NotoSerif-latin.woff2', 'fonts/NotoSerif-latin-ext.woff2',
  'fonts/NotoSerif-italic-latin.woff2', 'fonts/NotoSerif-italic-latin-ext.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('ksiega-') && k !== VERSION) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => {
  if (e.data === 'update') self.skipWaiting();
  if (e.data === 'check') e.waitUntil((async () => {
    const c = await caches.open(VERSION); let missing = 0;
    for (const f of FILES) if (!await c.match(f)) missing++;
    e.source.postMessage({ offline: missing === 0 });
  })());
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    const hit = await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' && await c.match('index.html'));
    return hit || fetch(e.request);
  })());
});
