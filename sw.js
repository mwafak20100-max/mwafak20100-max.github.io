/* Service worker for tools-library.pages.dev
 *
 * The site changes every day, so nothing is ever served from the cache while
 * the network answers: every request goes to the server first and the cache is
 * only a fallback for when the visitor is offline. Pages are never precached,
 * so a returning visitor always gets the page the server has now.
 */
const CACHE = "tools-library-offline-v2";
const PRECACHE = ["/manifest.json", "/assets/img/pwa-192-v2.png", "/assets/img/pwa-512-v2.png"];

const OFFLINE_HTML =
  "<!doctype html><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'>" +
  "<title>Offline</title><body style='font-family:system-ui;padding:2rem;max-width:38rem;margin:auto'>" +
  "<h1>You are offline</h1><p>Reconnect and reload to use the tools. Nothing you typed was uploaded anywhere.</p>";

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

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(async () => {
        const hit = await caches.match(request);
        if (hit) return hit;
        if (request.mode === "navigate") {
          return new Response(OFFLINE_HTML, {
            status: 503,
            headers: { "content-type": "text/html; charset=utf-8" }
          });
        }
        return new Response("", { status: 504 });
      })
  );
});
