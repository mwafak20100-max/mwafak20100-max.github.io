/* تخزين نص المصحف والخط والتلاوة على الجهاز، عشان يشتغل من غير إنترنت. */
var CACHE = 'quran-v7';
var CORE = [
  '/quran/',
  '/quran/app.js?v=7',
  '/quran/data/index.json',
  '/quran/fonts/amiri-quran.woff2',
  '/assets/style.css',
  '/assets/img/icon-64-v2.png'
];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(CORE.map(function (u) {
      return fetch(u, { cache: 'reload' }).then(function (r) { if (r && r.ok) return c.put(u, r); }).catch(function () {});
    }));
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) {
      if (k !== CACHE && k.indexOf('quran-') === 0) return caches.delete(k);
    }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  var u = new URL(req.url);
  var sameOrigin = u.origin === location.origin;
  var inQuran = sameOrigin && u.pathname.indexOf('/quran/') === 0;
  var isAudio = /(^|\.)everyayah\.com$/.test(u.hostname) ||
                (sameOrigin && u.pathname.indexOf('/audio/') === 0);
  var inAssets = sameOrigin && (u.pathname === '/assets/style.css' ||
                 u.pathname.indexOf('/assets/img/') === 0);
  if (!inQuran && !isAudio && !inAssets) return;

  /* صفحة المصحف نفسها: من الشبكة الأول، ولو مفيش نت من المخزن */
  if (inQuran && (u.pathname === '/quran/' || u.pathname === '/quran/index.html')) {
    e.respondWith(
      fetch(req).then(function (r) {
        var copy = r.clone();
        caches.open(CACHE).then(function (c) { c.put('/quran/', copy); });
        return r;
      }).catch(function () {
        return caches.match('/quran/').then(function (hit) {
          return hit || caches.match(req, { ignoreSearch: true });
        });
      })
    );
    return;
  }

  /* النص والخط والصوت: من المخزن الأول، ولو مش موجود نجيبه ونخزنه */
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (r) {
        if (r && (r.ok || r.type === 'opaque')) {
          var copy = r.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return r;
      });
    })
  );
});
