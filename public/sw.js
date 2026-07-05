// Sherehe service worker — makes the installed PWA resilient:
// pages are network-first (cache fallback + offline page), map tiles and
// poster images are stale-while-revalidate for instant repeat loads.
const VERSION = "sherehe-v1";
const OFFLINE_URL = "/offline";
const ASSET_HOSTS = [
  self.location.hostname,
  "basemaps.cartocdn.com",
  "tiles.openfreemap.org",
  "wsrv.nl",
  "images.unsplash.com",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.add(OFFLINE_URL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.pathname.startsWith("/api/")) return; // live data stays live

  // Pages: network-first, cache fallback, then the offline page.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(request, copy));
          return res;
        })
        .catch(() =>
          caches
            .match(request)
            .then((hit) => hit || caches.match(OFFLINE_URL))
        )
    );
    return;
  }

  // Tiles, posters, fonts, static chunks: stale-while-revalidate.
  const isAsset = ["image", "style", "script", "font"].includes(
    request.destination
  );
  const hostOk = ASSET_HOSTS.some(
    (h) => url.hostname === h || url.hostname.endsWith("." + h)
  );
  if (isAsset && hostOk) {
    event.respondWith(
      caches.open(VERSION).then(async (cache) => {
        const hit = await cache.match(request);
        const net = fetch(request)
          .then((res) => {
            if (res.ok) cache.put(request, res.clone());
            return res;
          })
          .catch(() => hit);
        return hit || net;
      })
    );
  }
});
