const noticeCache = 'gym-tracker-retirement-v1';
const noticeURL = new URL('index.html', self.registration.scope);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(noticeCache);
    await cache.add(new Request(noticeURL, { cache: 'reload' }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate' ||
      !event.request.url.startsWith(self.registration.scope)) return;

  event.respondWith((async () => {
    const cache = await caches.open(noticeCache);
    return await cache.match(noticeURL) || await fetch(noticeURL);
  })());
});
