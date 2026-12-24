// 한 번 연 페이지를 기기에 두어 오프라인에서도 쓰게 한다. 입력값은 다루지 않는다.
const PAGES = 'iw-pages-1';
const ASSETS = 'iw-assets-1';
const MAX_PAGES = 60;
const MAX_ASSETS = 150;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('iw-') && key !== PAGES && key !== ASSETS).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

async function keep(name, max, request, response) {
  const cache = await caches.open(name);
  await cache.put(request, response);
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((key) => cache.delete(key)));
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (url.pathname.includes('/_astro/')) {
    // 이름에 해시가 있어 내용이 바뀌지 않는다.
    event.respondWith((async () => {
      const saved = await caches.match(request, { cacheName: ASSETS });
      if (saved) return saved;
      const response = await fetch(request);
      if (response.ok) event.waitUntil(keep(ASSETS, MAX_ASSETS, request, response.clone()));
      return response;
    })());
    return;
  }

  const page = request.mode === 'navigate' || (request.headers.get('accept') ?? '').includes('text/html') || url.pathname.endsWith('/');
  if (!page) return;
  // 늘 새 버전을 먼저 받고, 연결이 안 될 때만 저장본을 쓴다.
  const key = url.origin + url.pathname;
  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response.ok && !response.redirected) event.waitUntil(keep(PAGES, MAX_PAGES, key, response.clone()));
      return response;
    } catch (error) {
      const saved = await caches.match(key, { cacheName: PAGES });
      if (saved) return saved;
      throw error;
    }
  })());
});
