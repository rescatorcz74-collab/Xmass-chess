// Service worker – díky němu šachy fungují i bez internetu a dají se přidat na plochu.
// Při každé nové verzi stačí změnit číslo verze, aby si telefony stáhly novinky.
const CACHE = 'vanocni-sachy-v1.3';
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './en/',
  './en/index.html',
  './en/manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

// Stockfish se ukládá zvlášť – kdyby chyběl, hra offline funguje dál
const EXTRA = ["./stockfish/stockfish-19-lite-single.js", "./stockfish/stockfish-19-lite-single.wasm"];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(CORE).then(() => Promise.all(EXTRA.map((u) => c.add(u).catch(() => null)))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('vanocni-sachy-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== self.location.origin && !isFont) return;
  // nejdřív z mezipaměti (rychlé a offline), na pozadí se stáhne čerstvá verze
  event.respondWith(
    caches.open(CACHE).then((cache) =>
      cache.match(req).then((cached) => {
        const fresh = fetch(req).then((res) => {
          if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
          return res;
        }).catch(() => cached);
        return cached || fresh;
      })
    )
  );
});
