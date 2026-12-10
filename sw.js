// Service worker Zuzčina dne: offline mezipaměť a upomínky. Generuje build.mjs (verze a seznam souborů).
const VERSION = '202612100759-1955093e';
const PRECACHE = ["./","./app.js","./chunks/xlsx-X4UXLWU3.js","./fonts/pjs-latin-400.woff2","./fonts/pjs-latin-600.woff2","./fonts/pjs-latin-700.woff2","./fonts/pjs-latin-800.woff2","./fonts/pjs-latin-ext-400.woff2","./fonts/pjs-latin-ext-600.woff2","./fonts/pjs-latin-ext-700.woff2","./fonts/pjs-latin-ext-800.woff2","./guard.js","./icons/apple-touch-icon.png","./icons/badge-72.png","./icons/icon-192.png","./icons/icon-512.png","./icons/icon-maskable-512.png","./index.html","./kb.json","./manifest.webmanifest","./styles.css"];
const CACHE = 'zd-' + VERSION;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  // Předchozí verzi nechat: stránka, která se zrovna spouští ve staré verzi, si z ní ještě dočte své soubory.
  // Starší verze smazat (názvy obsahují čas, takže se dají seřadit).
  e.waitUntil(caches.keys().then((ks) => {
    const older = ks.filter((k) => k.startsWith('zd-') && k !== CACHE).sort();
    return Promise.all(older.slice(0, -1).map((k) => caches.delete(k)));
  }).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return; // server (Supabase) jde vždy přímo na síť
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = (await c.match(req, { ignoreSearch: true })) || (await caches.match(req, { ignoreSearch: true }));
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

const pad = (n) => String(n).padStart(2, '0');
function textOf(o) {
  if (o.type === 'alert') return o.title;
  let t = (o.title || o.text || 'Upomínka').split('\n')[0].slice(0, 110);
  if (o.type === 'event') { const s = new Date(o.start); t = (o.allDay ? 'Dnes: ' : `${s.getHours()}:${pad(s.getMinutes())} `) + t + (o.place ? ' · ' + o.place : ''); }
  return t + (o.patient ? ` (${o.patient})` : '');
}
function openOf(o) {
  if (o.open) return o.open;
  if (o.type === 'event') { const d = new Date(o.start); return `#/kalendar?d=${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
  if (o.patient) return '#/pacient/' + o.patient;
  return o.personal ? '#/zapisnik?f=osobni' : '#/zapisnik';
}
async function decryptItem(key, it) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(it.iv), additionalData: new TextEncoder().encode(it.id) }, key, b64d(it.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}

// Push přijde bez obsahu. Co ukázat, rozhoduje plán upozornění v zařízení (meta 'notifyPlan': id → čas),
// text se rozšifruje tady, jen když je zařízení odemčené na trvalo. Jinak obecná upomínka.
async function showDue() {
  let shown = 0, recent = false;
  try {
    const db = await idb();
    const get = (st, k) => rq(db.transaction(st).objectStore(st).get(k));
    const keyRow = await get('meta', 'cachedKey');
    const planRow = await get('meta', 'notifyPlan');
    const notRow = await get('meta', 'notified');
    const lastRow = await get('meta', 'lastShownAt');
    const notified = (notRow && notRow.v) || {};
    const plan = planRow && planRow.v && planRow.v.at;
    const silent = !!(planRow && planRow.v && planRow.v.silent);
    const now = Date.now();
    recent = !!(lastRow && now - lastRow.v < 120000);
    if (keyRow && keyRow.v) {
      if (plan) {
        for (const [id, at] of Object.entries(plan)) {
          const t = new Date(at).getTime();
          if (t > now + 90000 || t <= now - 26 * 3600000 || notified[id] === at) continue;
          const it = await get('items', id);
          if (!it || it.deleted || !it.ct) continue;
          let o;
          try { o = await decryptItem(keyRow.v, it); } catch (e) { continue; }
          if (o.done) continue;
          await self.registration.showNotification('Zuzčin den', { body: textOf(o), tag: o.id, data: { open: openOf(o) }, silent, ...ICON });
          notified[id] = at; shown++;
        }
      } else {
        // starší data bez plánu: upomínky ze zápisníku podle jejich času
        const items = await rq(db.transaction('items').objectStore('items').getAll());
        for (const it of items) {
          if (it.deleted || !it.ct) continue;
          let o;
          try { o = await decryptItem(keyRow.v, it); } catch (e) { continue; }
          if (o.type !== 'note' || o.done || !o.remindAt) continue;
          const t = new Date(o.remindAt).getTime();
          if (t <= now + 90000 && t > now - 12 * 3600000 && notified[o.id] !== o.remindAt) {
            await self.registration.showNotification('Zuzčin den', { body: textOf(o), tag: o.id, data: { open: openOf(o) }, ...ICON });
            notified[o.id] = o.remindAt; shown++;
          }
        }
      }
      const t = db.transaction('meta', 'readwrite');
      t.objectStore('meta').put({ k: 'notified', v: notified });
      if (shown) t.objectStore('meta').put({ k: 'lastShownAt', v: now });
    }
  } catch (e) { /* zařízení je zamčené nebo databáze není – ukáže se obecná upomínka */ }
  if (shown) return;
  // Víc upomínek ve stejnou chvíli = víc pushů: ty další jen tiše obnoví už ukázané upozornění.
  const open = recent ? await self.registration.getNotifications() : [];
  if (open.length) {
    const n = open[open.length - 1];
    await self.registration.showNotification(n.title, { body: n.body, tag: n.tag, data: n.data, silent: true, ...ICON });
  } else {
    await self.registration.showNotification('Zuzčin den', { body: 'Máš upomínku. Otevři aplikaci.', tag: 'zd-remind', data: { open: '#/' }, ...ICON });
  }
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
