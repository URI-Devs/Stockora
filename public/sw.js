const CACHE = "hardware-shop-shell-v2-3";
const APP_SHELL = ["/", "/manifest.webmanifest", "/logo.svg", "/fonts/NotoNaskhArabic.ttf"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      await cache.addAll(APP_SHELL);
      const response = await fetch("/");
      const html = await response.text();
      const assets = [...html.matchAll(/(?:src|href)="([^"]+\/_next\/static\/[^"]+)"/g)].map(
        (match) => match[1]
      );
      if (assets.length > 0) {
        await cache.addAll([...new Set(assets)]).catch(() => undefined);
      }
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Never serve cached API responses — always hit the live backend for auth, bootstrap, and data.
  if (url.pathname.startsWith("/api/")) return;

  // Network-first for HTML/navigation requests so fresh Next.js bundles always load when online,
  // while still falling back to the cached app shell when offline.
  if (event.request.mode === "navigate" || url.pathname === "/") {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            void caches.open(CACHE).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => caches.match(event.request).then((cached) => cached || caches.match("/")))
    );
    return;
  }

  // Cache-first for static assets (fonts, images, /_next/static chunks).
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          void caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      });
    })
  );
});
