const cacheName = "rns-loadcalc-ca26d135738c";
const base = self.registration.scope;
const assets = ["./", "./index.html", "./manifest.webmanifest",
  "./icon-180.png", "./icon-192.png", "./icon-512.png"];
const urls = new Set(assets.map(path => new URL(path, base).href));

self.addEventListener("install", event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(assets)));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith("rns-loadcalc-") && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (event.request.mode === "navigate" && new URL("./", url).href === base) {
    event.respondWith(fetch(event.request).catch(async () =>
      (await caches.open(cacheName)).match(new URL("./index.html", base))));
    return;
  }
  if (urls.has(url.href)) {
    event.respondWith(caches.open(cacheName)
      .then(cache => cache.match(event.request))
      .then(response => response || fetch(event.request)));
  }
});