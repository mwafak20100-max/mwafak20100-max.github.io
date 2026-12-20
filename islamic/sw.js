/* أذكاري — service worker: كل الصفحات والملفات محفوظة للعمل بدون إنترنت */
var V = "adhkari-v1";
var FILES = [
  "/islamic/", "/islamic/azkar/", "/islamic/tasbih/", "/islamic/names/",
  "/islamic/dua/", "/islamic/arbaeen/", "/islamic/qibla/",
  "/islamic/en/", "/islamic/en/azkar/", "/islamic/en/tasbih/", "/islamic/en/names/",
  "/islamic/en/dua/", "/islamic/en/arbaeen/", "/islamic/en/qibla/",
  "/islamic/app.css?v=1", "/islamic/app.js?v=1", "/islamic/manifest.webmanifest",
  "/islamic/data/azkar.js?v=1", "/islamic/data/tasbih.js?v=1", "/islamic/data/names.js?v=1",
  "/islamic/data/duas.js?v=1", "/islamic/data/arbaeen.js?v=1",
  "/islamic/icons/icon-192.png", "/islamic/icons/icon-512.png", "/islamic/icons/icon-maskable-512.png"
];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(V).then(function (c) {
    return Promise.all(FILES.map(function (u) { return c.add(new Request(u, { cache: "reload" })).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;         /* الإعلانات وباقي النطاقات: من الشبكة */
  if (url.pathname.indexOf("/islamic/") !== 0) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(V).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () {
      return caches.match("/islamic/");
    });
  }));
});
