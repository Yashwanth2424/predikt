const CACHE = 'predikt-f2a8e5571092';
const FILES = ["./","manifest.webmanifest","icon.svg","icon-180.png","assets/advisor.worker-CieakxU9.js","assets/grenze-gotisch-latin-700-normal-g6QHxihQ.woff2","assets/index-DcOqW5GL.css","assets/index-zAGyE3w1.js","assets/levels.worker-Dm0DHvpq.js","assets/outfit-latin-500-normal-B4qcjdHo.woff2","assets/outfit-latin-700-normal-BxWJ8wln.woff2","assets/outfit-latin-ext-500-normal-B-CuigKl.woff2","assets/outfit-latin-ext-700-normal-DYKB5uf_.woff2"];

self.addEventListener('install', (event) => {
  const requests = FILES.map((file) => new Request(file, { cache: 'reload' }));
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(requests))
      .then(() => self.skipWaiting()),
  );
});

// The previous version stays for pages that are still open with it.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => names.filter((name) => /^(predikt|trick-helper)-/.test(name) && name !== CACHE))
      .then((old) => Promise.all(old.slice(0, -1).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const isPage = request.mode === 'navigate';
  const saved = isPage
    ? caches.open(CACHE).then((cache) => cache.match('./'))
    : caches.match(request);
  event.respondWith(saved.then((response) => response ?? fetch(request)));
});
