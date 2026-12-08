// Rozšifrovaná data v paměti + zápis zašifrovaných kopií do IndexedDB.
import * as db from './db.js';
import { encryptObj, decryptObj } from './crypto.js';
import { uid, nowISO } from './util.js';

const mem = new Map();
let key = null;
const listeners = new Set();
let changeHook = null; // engine: naplánuje synchronizaci

export const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const emit = () => { for (const fn of listeners) fn(); };
export const setChangeHook = (fn) => { changeHook = fn; };
export const isUnlocked = () => !!key;

export async function unlock(cryptoKey) {
  key = cryptoKey;
  mem.clear();
  const rows = await db.getAll('items');
  let bad = 0;
  for (const r of rows) {
    if (r.deleted) continue;
    try { mem.set(r.id, await decryptObj(key, r.id, r.ct, r.iv)); } catch (e) { bad++; }
  }
  if (bad) console.warn('Nepodařilo se rozšifrovat položek:', bad);
  emit();
}
export function lockClear() { key = null; mem.clear(); emit(); }

export const all = (type) => [...mem.values()].filter((o) => o.type === type);
export const get = (id) => mem.get(id);
export const count = () => mem.size;

export async function save(obj) {
  if (!key) throw new Error('Trezor je zamčený');
  const o = { ...obj };
  if (!o.id) o.id = uid();
  o.modifiedAt = nowISO();
  if (!o.createdAt) o.createdAt = o.modifiedAt;
  mem.set(o.id, o);
  const { ct, iv } = await encryptObj(key, o);
  await db.put('items', { id: o.id, ct, iv, deleted: false, modifiedAt: o.modifiedAt, dirty: true });
  emit();
  changeHook && changeHook();
  return o;
}
export async function saveMany(objs) {
  const rows = [];
  for (const obj of objs) {
    const o = { ...obj };
    if (!o.id) o.id = uid();
    o.modifiedAt = nowISO();
    if (!o.createdAt) o.createdAt = o.modifiedAt;
    mem.set(o.id, o);
    const { ct, iv } = await encryptObj(key, o);
    rows.push({ id: o.id, ct, iv, deleted: false, modifiedAt: o.modifiedAt, dirty: true });
  }
  await db.putMany('items', rows);
  emit();
  changeHook && changeHook();
}
export async function remove(id) {
  mem.delete(id);
  await db.put('items', { id, ct: '', iv: '', deleted: true, modifiedAt: nowISO(), dirty: true });
  emit();
  changeHook && changeHook();
}

// --- pro synchronizaci
export async function dirtyRows() { return (await db.getAll('items')).filter((r) => r.dirty); }
export async function markClean(ids, sentRows) {
  const sent = new Map(sentRows.map((r) => [r.id, r.modifiedAt]));
  const rows = (await db.getAll('items')).filter((r) => ids.includes(r.id) && r.modifiedAt === sent.get(r.id));
  await db.putMany('items', rows.map((r) => ({ ...r, dirty: false })));
}
/** Položka ze serveru. Vrací true, když se něco změnilo. Novější místní neodeslaná změna má přednost. */
export async function applyRemote(row) {
  const local = await db.get('items', row.id);
  if (local && local.dirty && local.modifiedAt > row.client_modified_at) return false;
  if (local && !local.dirty && local.modifiedAt === row.client_modified_at && local.ct === row.ciphertext) return false;
  if (row.deleted) {
    mem.delete(row.id);
    await db.put('items', { id: row.id, ct: '', iv: '', deleted: true, modifiedAt: row.client_modified_at, dirty: false });
    return true;
  }
  try {
    const obj = await decryptObj(key, row.id, row.ciphertext, row.iv);
    mem.set(row.id, obj);
    await db.put('items', { id: row.id, ct: row.ciphertext, iv: row.iv, deleted: false, modifiedAt: row.client_modified_at, dirty: false });
    return true;
  } catch (e) {
    console.warn('Položku ze serveru nejde rozšifrovat', row.id);
    return false;
  }
}

// --- záloha do souboru (zůstává zašifrovaná, otevře ji heslo nebo záchranný klíč)
export async function backupPayload(keyring, email) {
  const rows = await db.getAll('items');
  return {
    format: 'zuzcin-den-zaloha', version: 1, createdAt: nowISO(), email,
    keyring, items: rows.map(({ id, ct, iv, deleted, modifiedAt }) => ({ id, ct, iv, deleted, modifiedAt })),
  };
}
/** Obnova ze zálohy: rozšifruje položky klíčem ze zálohy a uloží je jako nové změny (novější vyhrává). */
export async function restoreFromBackup(backup, backupKey) {
  let added = 0, skipped = 0;
  const toSave = [];
  for (const r of backup.items || []) {
    if (r.deleted || !r.ct) continue;
    try {
      const obj = await decryptObj(backupKey, r.id, r.ct, r.iv);
      const cur = mem.get(r.id);
      if (cur && cur.modifiedAt >= obj.modifiedAt) { skipped++; continue; }
      toSave.push(obj); added++;
    } catch (e) { skipped++; }
  }
  const keep = toSave.map((o) => ({ ...o }));
  for (const o of keep) {
    mem.set(o.id, o);
    const { ct, iv } = await encryptObj(key, o);
    await db.put('items', { id: o.id, ct, iv, deleted: false, modifiedAt: o.modifiedAt, dirty: true });
  }
  emit();
  changeHook && changeHook();
  return { added, skipped };
}

// --- jednorázové objekty (nastavení, pokrok v Akademii, snímek z Excelu)
// Pevná ID, aby dvě zařízení nevytvořila každé svoje nastavení – pak vyhraje novější změna.
export const SINGLE_IDS = {
  settings: '00000000-0000-4000-8000-000000000001',
  progress: '00000000-0000-4000-8000-000000000002',
  excel: '00000000-0000-4000-8000-000000000003',
};
export function single(type) { return mem.get(SINGLE_IDS[type]) || all(type)[0] || null; }
export async function saveSingle(type, patch) {
  const cur = single(type) || { type };
  return save({ ...cur, ...patch, type, id: SINGLE_IDS[type] || cur.id });
}
