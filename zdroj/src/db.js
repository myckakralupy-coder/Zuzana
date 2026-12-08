// IndexedDB: zašifrované položky (items) a místní nastavení (meta).
let dbp = null;
export const DB_NAME = 'zuzcin-den';

export function idb() {
  if (!dbp) {
    dbp = new Promise((resolve, reject) => {
      const r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = () => {
        const db = r.result;
        if (!db.objectStoreNames.contains('items')) db.createObjectStore('items', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'k' });
      };
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
  }
  return dbp;
}
const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
function done(t) { return new Promise((res, rej) => { t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); }

export async function getAll(store) { const db = await idb(); return req(db.transaction(store).objectStore(store).getAll()); }
export async function get(store, key) { const db = await idb(); return req(db.transaction(store).objectStore(store).get(key)); }
export async function put(store, val) { const db = await idb(); const t = db.transaction(store, 'readwrite'); t.objectStore(store).put(val); return done(t); }
export async function putMany(store, vals) {
  if (!vals.length) return;
  const db = await idb(); const t = db.transaction(store, 'readwrite'); const s = t.objectStore(store);
  for (const v of vals) s.put(v);
  return done(t);
}
export async function del(store, key) { const db = await idb(); const t = db.transaction(store, 'readwrite'); t.objectStore(store).delete(key); return done(t); }
export async function clear(store) { const db = await idb(); const t = db.transaction(store, 'readwrite'); t.objectStore(store).clear(); return done(t); }

export const meta = {
  get: async (k) => (await get('meta', k))?.v,
  set: (k, v) => put('meta', { k, v }),
  del: (k) => del('meta', k),
};
