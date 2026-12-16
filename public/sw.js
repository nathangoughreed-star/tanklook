// TankLook service worker (lane W): makes the site installable; with the person's say-so (R393) it saves the whole app so it opens offline.
// - The page itself (navigations): network first, so a push to main shows on the next open; the cached copy only
//   when offline.
// - Vite's hashed files under assets/ never change: cache first, capped so old builds do not pile up.
// - Fish art under art/fish/ requested with ?v=<build stamp> (photofish.ts): the stamp is in the URL, so the file at that URL never changes: cache first,
//   no revalidation round trip per image on a repeat visit. Without ?v= (the review page, old models): network first.
// - Everything else on this origin: network first, cached copy when offline.
// - Other origins (the aqadvisor proxy, fonts, CDNs) are not touched: stocking advice is never served stale.
// - Offline (R393, 2026-12-16): only when the person chooses (the first-visit question or Settings > Offline use, src/shell/offlineSave.ts) the page sends
//   'precache' and the worker saves every app file listed in offline-list.json (scripts/offline-list-plugin.mjs: all lazy chunks, CSS, the baked species / gear /
//   plant / tank pictures) plus every fish's pictures, about 34 MB in all, so the whole app opens with no connection. Someone who chose it is topped up quietly on later
//   visits; files of an older build are dropped once the new set is in. Nothing downloads on its own. The first visit's own files were fetched before this worker
//   controlled the page, so without saving, a first visit leaves only the page itself.
const CACHE = 'tanklook-v2';   // v2 (lane FD, 2026-11-25): versioned fish art is cache first
const ASSET_CAP = 260; // files kept under assets/ (a build has about 130, all saved by precache()); the oldest go first
const FISH_CAP = 1100;  // versioned fish images kept under art/fish/ (all 137 photo fish are about 800 files, 25 MB; a rebuilt fish leaves its old URL behind)

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './manifest.webmanifest'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('tanklook-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function networkFirst(req, key) {
  const c = await caches.open(CACHE);
  try {
    // no-cache: GitHub Pages sends max-age=600, so a plain fetch could hand back a page up to 10 min old (Nathan saw an
    // old build after a push); this revalidates with the server every time (a 304 when nothing changed)
    const res = await fetch(req, { cache: 'no-cache' });
    if (res.ok) await c.put(key ?? req, res.clone());
    return res;
  } catch (err) {
    const hit = await c.match(key ?? req, { ignoreVary: true });
    if (hit) return hit;
    throw err;
  }
}

async function cacheFirst(req, tag = '/assets/', cap = ASSET_CAP) {
  const c = await caches.open(CACHE);
  const hit = await c.match(req, { ignoreVary: true });   // ignoreVary: a host that sends Vary: Origin (vite preview) would not match a file saved by precache(), which sends no Origin
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) {
    await c.put(req, res.clone());
    const old = (await c.keys()).filter((r) => r.url.includes(tag));
    for (const r of old.slice(0, Math.max(0, old.length - cap))) await c.delete(r);
  }
  return res;
}

let saving = null;
const tell = async (m) => { for (const c of await self.clients.matchAll()) c.postMessage(m); };
/** Saves what offline-list.json names plus `extra` (the page's fish picture URLs) that is not saved yet (6 at a time, low priority), telling the pages how far it is;
 *  then drops cached assets/ files of older builds. Runs only when the person chose to save (src/shell/offlineSave.ts), and to top up for someone who did. */
function precache(extra = []) {
  return saving ??= (async () => {
    const c = await caches.open(CACHE);
    let list; try { list = await (await fetch('./offline-list.json', { cache: 'no-cache' })).json(); } catch { await tell({ type: 'offline-done', failed: true }); return; }   // offline now, or an old deploy without the list
    const want = [...list.code, ...list.pics].map((f) => new URL(f, self.registration.scope).href).concat(extra.filter((u) => typeof u === 'string' && u.startsWith(self.registration.scope + 'art/fish/')));
    const have = new Set((await c.keys()).map((r) => r.url));
    const todo = want.filter((u) => !have.has(u));
    let bad = 0, next = 0, done = 0;
    await Promise.all(Array.from({ length: 6 }, async () => {
      while (next < todo.length) {
        const u = todo[next++];
        try { const res = await fetch(u, { priority: 'low' }); if (res.ok) await c.put(u, res); else bad++; } catch { bad++; }
        if (++done % 15 === 0) void tell({ type: 'offline-progress', done, total: todo.length });
      }
    }));
    if (!bad) { const keep = new Set(want); for (const r of await c.keys()) if (r.url.includes('/assets/') && !keep.has(r.url)) await c.delete(r); }
    await tell({ type: 'offline-done', bad, downloaded: todo.length - bad });
  })().finally(() => { saving = null; });
}
self.addEventListener('message', (e) => { if (e.data && e.data.type === 'precache') e.waitUntil(precache(Array.isArray(e.data.extra) ? e.data.extra : [])); });

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // the app page is cached once whatever its query (?debug, ?ar=ios), so it opens offline from any link to it;
  // other pages (review.html) are cached as themselves
  if (req.mode === 'navigate') {
    const app = url.href.startsWith(self.registration.scope) && /^(index\.html)?$/.test(url.pathname.slice(new URL(self.registration.scope).pathname.length));
    e.respondWith(networkFirst(req, app ? self.registration.scope : undefined)); return;
  }
  if (url.pathname.includes('/assets/')) { e.respondWith(cacheFirst(req)); return; }
  if (url.pathname.includes('/art/fish/') && url.searchParams.has('v')) { e.respondWith(cacheFirst(req, '/art/fish/', FISH_CAP)); return; }
  e.respondWith(networkFirst(req));
});
