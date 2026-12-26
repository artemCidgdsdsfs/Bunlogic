const scope = self.registration.scope;
const key = 'bunlogic-pwa-v5-' + new URL(scope).pathname;
const index = new URL('index.html', scope).href;
const assets = ['manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png','icon-maskable-512.png'].map(file=>new URL(file,scope).href);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(key);
    await cache.add(new Request(index,{cache:'reload'}));
    await Promise.all(assets.map(url => cache.add(new Request(url,{cache:'reload'})).catch(()=>{})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const old = ['bunlogic-pwa-v1','bunlogic-pwa-v2','bunlogic-pwa-v3','bunlogic-pwa-v4'];
    for (const name of await caches.keys()) {
      if (!old.includes(name)) continue;
      const cache = await caches.open(name);
      for (const req of await cache.keys()) if (req.url.startsWith(scope)) await cache.delete(req);
      if (!(await cache.keys()).length) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  const url = new URL(request.url);
  url.hash = url.search = '';
  const page = url.href === scope || url.href === index;
  if (!page && !assets.includes(url.href)) return;
  const entry = page ? index : url.href;
  event.respondWith((async () => {
    const cache = await caches.open(key);
    try {
      const response = await fetch(request,{cache:'no-cache'});
      if (!response.ok) return (await cache.match(entry)) || response;
      if (response.status === 200) await cache.put(entry,response.clone()).catch(()=>{});
      return response;
    } catch (error) {
      return (await cache.match(entry)) || Response.error();
    }
  })());
});
