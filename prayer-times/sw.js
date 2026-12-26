/* Offline shell for the prayer times page.
   Only this page and the site's own styles/icon are cached: nothing from
   another domain (the ad) is ever stored here. Network first, cache as the
   fallback, so a visitor with a connection always gets the current page. */
var CACHE = 'prayer-times-v1';
var SHELL = ['/prayer-times/', '/assets/style.css', '/assets/img/icon-64-v2.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(SHELL).catch(function () {});
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) {
      return caches.delete(k);
    }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.indexOf('/prayer-times') !== 0 && SHELL.indexOf(url.pathname) === -1) return;
  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        if (hit) return hit;
        return caches.match('/prayer-times/').then(function (page) {
          return page || new Response('أوفلاين', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
        });
      });
    })
  );
});
