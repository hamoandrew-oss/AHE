/* GRIDLINE service worker (build 142).
   Makes the app installable and lets it open with no signal.
   - The page itself: network first, so a new build always arrives; the saved copy is used only when offline.
   - version.json: never cached, so the "new version" banner keeps working.
   - Icons and manifest: saved copy first.
   - Anything on another site (Supabase, the AI proxy, CDNs): not touched. */
const CACHE = "gridline-shell-v1";
const SHELL = ["./", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("gridline-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (/version\.json$|releases\.json$/.test(url.pathname)) return;
  const isPage = req.mode === "navigate" || /\/(index\.html)?$/.test(url.pathname);
  if (isPage) {
    e.respondWith(fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put("./", copy)); }
      return res;
    }).catch(() => caches.match("./").then((r) => r || caches.match(req))));
    return;
  }
  e.respondWith(caches.match(req).then((r) => r || fetch(req)));
});
