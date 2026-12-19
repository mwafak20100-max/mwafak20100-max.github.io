/* Service worker for mwafak-tools.pages.dev
 *
 * The site's pages and assets work offline once visited. Dynamic routes
 * (short links, the shortener, and the ad redirect page) always go to the
 * network so a short link never serves a stale destination.
 */
const CACHE = "mwafak-tools-pwa-v1";
const PRECACHE = ["/", "/manifest.json", "/assets/img/pwa-192.png", "/assets/img/pwa-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  let url;
  try { url = new URL(request.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (/^\/(s|shortener|api)\//.test(url.pathname)) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const hit = await caches.match(request);
          if (hit) return hit;
          const home = await caches.match("/");
          if (home) return home;
          return new Response(
            "<!doctype html><meta charset='utf-8'><title>Offline</title><body style='font-family:system-ui;padding:2rem'><h1>You are offline</h1><p>Reconnect to use the tools that need the internet. Everything else keeps working.</p>",
            { status: 503, headers: { "content-type": "text/html; charset=utf-8" } }
          );
        })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((hit) => {
      if (hit) return hit;
      return fetch(request).then((response) => {
        if (response && response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      });
    })
  );
});
