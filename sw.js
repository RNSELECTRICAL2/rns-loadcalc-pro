const cacheName = "rns-loadcalc-electrical-tools-transfer-2";
const base = self.registration.scope;
const assets = ["./", "./index.html", "./manifest.webmanifest",
  "./icon-180.png", "./icon-192.png", "./icon-512.png", "./logo-rns.jpg",
  "./certificaciones/core.js?v=9", "./inspections.js", "./tools.js", "./onedrive.js"];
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
  if (event.request.mode === "navigate" && urls.has(url.origin + url.pathname)) {
    const network = fetch(event.request).catch(() => null);
    event.respondWith((async () => {
      const response = await network;
      if (response?.ok) return response;
      const cached = await (await caches.open(cacheName)).match(new URL("./index.html", base));
      return cached || response || Response.error();
    })());
    return;
  }
  if (urls.has(url.href)) {
    event.respondWith(caches.open(cacheName)
      .then(cache => cache.match(event.request))
      .then(response => response || fetch(event.request)));
  }
});
