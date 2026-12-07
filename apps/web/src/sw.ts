// The service worker: it keeps every file of the app, the WebAssembly and the built-in sounds, so
// the app works offline once loaded (ADR-0040 item 7, NF-9). The list and the version are written
// in by build.mjs; a new build is a new cache, and the old one goes.

declare const __FILES__: string[];
declare const __VERSION__: string;

const sw = self as unknown as {
  addEventListener(type: string, fn: (e: any) => void): void;
  skipWaiting(): Promise<void>;
  clients: { claim(): Promise<void> };
};
const CACHE = `metronomy-${__VERSION__}`;

sw.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(cache => cache.addAll(__FILES__)).then(() => sw.skipWaiting()));
});

sw.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("metronomy-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => sw.clients.claim()),
  );
});

sw.addEventListener("fetch", e => {
  const request: Request = e.request;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(async cache => {
      const hit = await cache.match(request, { ignoreSearch: true });
      return hit ?? fetch(request);
    }),
  );
});
