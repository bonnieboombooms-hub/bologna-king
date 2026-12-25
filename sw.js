/* Bologna King service worker: makes the game installable and lets the
   installed app open offline. Lives in assets/ with the manifest and
   icons; paths below are relative to this file. */
var CACHE = "bologna-king-v2";
/* Works from assets/sw.js or copied to the site root as sw.js */
var IN_ASSETS = /\/assets\/sw\.js$/.test(self.location.pathname);
var ROOT = IN_ASSETS ? "../" : "./";
var ASSETS = IN_ASSETS ? "./" : "assets/";
var CORE = [
  ROOT,
  ROOT + "index.html",
  ASSETS + "manifest.webmanifest",
  ASSETS + "icon-192.png",
  ASSETS + "icon-512.png",
  ASSETS + "icon-maskable-512.png",
  ASSETS + "apple-touch-icon.png",
  ASSETS + "favicon-32.png",
  ASSETS + "regal-backdrop.webp",
  ASSETS + "regal-king.webp",
  ASSETS + "regal-materials.webp",
  ASSETS + "regal-pieces.webp",
  ASSETS + "three.min.js"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      /* addAll fails wholesale if one file 404s; cache what we can */
      return Promise.all(CORE.map(function (url) {
        return cache.add(url).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return key === CACHE ? null : caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  if (req.mode === "navigate") {
    /* network-first so a fresh upload shows up, cache when offline */
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(ROOT + "index.html", copy); });
        return res;
      }).catch(function () {
        return caches.match(ROOT + "index.html");
      })
    );
    return;
  }
  event.respondWith(
    caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        if (res.ok && new URL(req.url).origin === self.location.origin) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      });
    })
  );
});
