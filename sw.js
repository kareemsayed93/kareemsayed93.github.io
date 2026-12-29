/* كريم سيد — service worker */
const CACHE = 'ks-v2';
const CORE = [
  '/',
  '/work/',
  '/recitation/',
  '/seerah/',
  '/en/',
  '/style.css',
  '/app.js',
  '/manifest.webmanifest',
  '/img/portrait.jpg',
  '/img/cover-zekrena.jpg',
  '/img/zekrena.jpg',
  '/img/seerah-1.jpg',
  '/img/seerah-2.jpg',
  '/img/infitar-1319.jpg',
  '/img/infitar-2022.jpg',
  '/img/dhariyat.jpg',
  '/fonts/naskh-400.ttf',
  '/fonts/naskh-700.ttf',
  '/fonts/aref-ruqaa-700-ar.woff2',
  '/fonts/ebgaramond-var-lat.woff2',
  '/icons/icon-192.png',
  '/icons/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()).catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // يوتيوب والصورة الخارجية: سيبها للشبكة

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('/')))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => hit);
    })
  );
});
