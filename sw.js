const CACHE = 'trick-helper-ef133ff43bd3';
const FILES = ["./","manifest.webmanifest","icon.svg","icon-180.png","assets/advisor.worker-Bpnj3i00.js","assets/grenze-gotisch-latin-700-normal-BhUG-mFY.woff2","assets/grenze-gotisch-latin-ext-700-normal-CfpoTvCO.woff2","assets/index-DP1z9OFy.css","assets/index-Dm0XA_Bd.js","assets/outfit-latin-500-normal-B4qcjdHo.woff2","assets/outfit-latin-700-normal-BxWJ8wln.woff2","assets/outfit-latin-ext-500-normal-B-CuigKl.woff2","assets/outfit-latin-ext-700-normal-DYKB5uf_.woff2","assets/rubik-latin-500-normal-BsWOxDhp.woff2","assets/rubik-latin-700-normal-DOyuzJTX.woff2","assets/rubik-latin-ext-500-normal-D9dt2bqp.woff2","assets/rubik-latin-ext-700-normal-DZFVQNhy.woff2"];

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
      .then((names) => names.filter((name) => name.startsWith('trick-helper-') && name !== CACHE))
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
