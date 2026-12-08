// Service worker Zuzčina dne: offline mezipaměť a upomínky. Generuje build.mjs (verze a seznam souborů).
const VERSION = '202612081425-41435db0';
const PRECACHE = ["./","./app.js","./chunks/xlsx-X4UXLWU3.js","./fonts/pjs-latin-400.woff2","./fonts/pjs-latin-600.woff2","./fonts/pjs-latin-700.woff2","./fonts/pjs-latin-800.woff2","./fonts/pjs-latin-ext-400.woff2","./fonts/pjs-latin-ext-600.woff2","./fonts/pjs-latin-ext-700.woff2","./fonts/pjs-latin-ext-800.woff2","./icons/apple-touch-icon.png","./icons/badge-72.png","./icons/icon-192.png","./icons/icon-512.png","./icons/icon-maskable-512.png","./index.html","./kb.json","./manifest.webmanifest","./styles.css"];
const CACHE = 'zd-' + VERSION;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('zd-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return; // server (Supabase) jde vždy přímo na síť
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const r = await fetch(req);
      if (r.ok && r.type === 'basic') c.put(req, r.clone());
      return r;
    } catch (err) {
      if (req.mode === 'navigate') { const idx = await c.match('./index.html') || await c.match('./'); if (idx) return idx; }
      throw err;
    }
  }));
});

// --- upomínky (push bez obsahu: text se rozšifruje tady, pokud je zařízení odemčené na trvalo)
function idb() {
  return new Promise((res, rej) => { const r = indexedDB.open('zuzcin-den', 1); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains('items')) db.createObjectStore('items', { keyPath: 'id' }); if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'k' }); }; });
}
const rq = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const b64d = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const ICON = { icon: 'icons/icon-192.png', badge: 'icons/badge-72.png' };

async function showDue() {
  let shown = 0;
  try {
    const db = await idb();
    const keyRow = await rq(db.transaction('meta').objectStore('meta').get('cachedKey'));
    const notRow = await rq(db.transaction('meta').objectStore('meta').get('notified'));
    const notified = (notRow && notRow.v) || {};
    if (keyRow && keyRow.v) {
      const items = await rq(db.transaction('items').objectStore('items').getAll());
      const now = Date.now();
      for (const it of items) {
        if (it.deleted || !it.ct) continue;
        let o;
        try {
          const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(it.iv), additionalData: new TextEncoder().encode(it.id) }, keyRow.v, b64d(it.ct));
          o = JSON.parse(new TextDecoder().decode(pt));
        } catch (e) { continue; }
        if (o.type !== 'note' || o.done || !o.remindAt) continue;
        const t = new Date(o.remindAt).getTime();
        if (t <= now + 90000 && t > now - 12 * 3600000 && notified[o.id] !== o.remindAt) {
          const body = (o.title || o.text || 'Upomínka').split('\n')[0].slice(0, 120) + (o.patient ? ` (${o.patient})` : '');
          await self.registration.showNotification('Zuzčin den', { body, tag: o.id, data: { open: '#/zapisnik' }, ...ICON });
          notified[o.id] = o.remindAt; shown++;
        }
      }
      const t = db.transaction('meta', 'readwrite'); t.objectStore('meta').put({ k: 'notified', v: notified });
    }
  } catch (e) { /* zařízení je zamčené nebo databáze není – ukáže se obecná upomínka */ }
  if (!shown) await self.registration.showNotification('Zuzčin den', { body: 'Máš upomínku. Otevři zápisník.', tag: 'zd-remind', data: { open: '#/zapisnik' }, ...ICON });
}
self.addEventListener('push', (e) => { e.waitUntil(showDue()); });
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const open = (e.notification.data && e.notification.data.open) || '#/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    for (const c of cs) { if ('focus' in c) { c.postMessage({ open }); return c.focus(); } }
    return self.clients.openWindow('./' + open);
  }));
});
