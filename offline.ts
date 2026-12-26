import type { Plugin } from 'vite';

const PUBLIC_FILES = ['manifest.webmanifest', 'icon.svg', 'icon-180.png'];
const isNeeded = (file: string) =>
  file !== 'index.html' && (!file.endsWith('.woff2') || file.includes('-latin-'));

const serviceWorker = (cacheName: string, files: string[]) => `
const CACHE = '${cacheName}';
const FILES = ${JSON.stringify(files)};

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
`;

async function shortHash(text: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)]
    .slice(0, 6)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    enforce: 'post',
    async generateBundle(_, bundle) {
      const page = bundle['index.html'];
      if (page?.type !== 'asset') this.error('index.html is missing from the build');
      const files = [
        './',
        ...PUBLIC_FILES,
        ...Object.keys(bundle).filter(isNeeded).sort(),
      ];
      const publicContents = await Promise.all(
        PUBLIC_FILES.map((file) =>
          this.fs.readFile(`public/${file}`, { encoding: 'utf8' }),
        ),
      );
      const version = await shortHash(
        [...files, page.source, ...publicContents].join('\n'),
      );
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: serviceWorker(`trick-helper-${version}`, files).trimStart(),
      });
    },
  };
}
