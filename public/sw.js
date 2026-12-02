// ViewDex service worker (#28). Deliberately minimal: it only shows an
// offline page when a page can't be loaded. It never caches pages or API
// responses, so one account's data can't be shown to the next account
// signed in on the same device (#15).

const CACHE = "viewdex-offline-v1";
const OFFLINE_URL = "/offline.html";
const ICON_URL = "/icons/icon-192x192.png";
const PRECACHE = [OFFLINE_URL, ICON_URL];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Also removes caches left by the old next-pwa/workbox worker
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
      // Start the page request while the worker boots
      if (self.registration.navigationPreload) {
        await self.registration.navigationPreload.enable();
      }
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  // The offline page's icon: from the network, or the precached copy when
  // there is none (otherwise the offline page shows a broken image)
  const url = new URL(request.url);
  if (request.mode !== "navigate" && url.origin === self.location.origin && url.pathname === ICON_URL) {
    event.respondWith(
      fetch(request).catch(async () => (await caches.match(ICON_URL)) || Response.error())
    );
    return;
  }

  // Everything else goes straight to the network as if there were no worker
  if (request.mode !== "navigate") return;

  event.respondWith(
    (async () => {
      try {
        const preloaded = await event.preloadResponse;
        if (preloaded) return preloaded;
        return await fetch(request);
      } catch {
        const offline = await caches.match(OFFLINE_URL);
        return offline || Response.error();
      }
    })()
  );
});
