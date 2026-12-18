// Image packs live in 'cf26-img' (written by the key page, content-named): kept across versions.
// Offline: keep the key page + the encrypted payload this device opens. New version string = fresh cache.
// An update re-downloads the payload only if the old cache held it; a first visit caches it when the gate fetches it.
const C = 'cf26-mxt4rm3s', CORE = ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const held = new Set();
    for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) { const m = r.url.match(/\/(payload\.bin)\?/); if (m) held.add(m[1]); }
    const c = await caches.open(C);
    await c.addAll(CORE.map(u => new Request(u, {cache: 'reload'})));
    // a payload that is gone (e.g. temp key withdrawn) must not fail the whole update
    await Promise.all([...held].map(f => c.add(new Request(`./${f}?v=mxt4rm3s`, {cache: 'reload'})).catch(() => {})));
  })());
  self.skipWaiting();
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== 'cf26-img').map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // artist embeds etc. stay online-only
  if (e.request.mode === 'navigate') { e.respondWith(caches.match('./').then(r => r || fetch(e.request))); return; }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(n => {
    if (n.ok && /\/payload\.bin$/.test(u.pathname)) { const copy = n.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, copy))); }
    return n;
  })));
});
