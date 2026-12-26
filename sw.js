// Offline-Betrieb: Mit Internet kommt immer die neueste Fassung, sonst die gespeicherte.
const CACHE = 'adr-studio-v1';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(n => n.startsWith('adr-studio-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

async function load(req) {
  const cache = await caches.open(CACHE);
  const key = req.mode === 'navigate' ? './' : req;
  const net = fetch(req, { cache: 'no-cache' }).then(async r => {
    if (r.ok) await cache.put(key, r.clone());
    return r;
  });
  net.catch(() => {});
  const saved = await cache.match(key, { ignoreSearch: true });
  if (!saved) return net;
  // Bei schlechtem Netz nach 3 Sekunden die gespeicherte Fassung nehmen
  const late = new Promise(r => setTimeout(() => r(saved), 3000));
  return Promise.race([net.then(r => r.ok ? r : saved, () => saved), late]);
}

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method === 'GET' && u.origin === location.origin && u.href.startsWith(self.registration.scope)) e.respondWith(load(e.request));
});
