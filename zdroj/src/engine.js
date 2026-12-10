// Řízení aplikace: účet, odemčení, synchronizace, upomínky, zálohy.
import * as store from './store.js';
import * as server from './server.js';
import { meta, clear } from './db.js';
import {
  createKeyring, unwrapWithPassword, unwrapWithRecovery, rewrapWithPassword, newRecovery,
  importDataKey, recoveryProof, parseRecoveryKey,
} from './crypto.js';
import { debounce, nowISO, download, toDateInput } from './util.js';
import { CONFIG } from './config.js';
import { buildPlan, notifyCfg, notifyText } from './agenda.js';
import { runWatcher } from './watcher.js';

export const hasServer = server.hasServer;
export const state = {
  phase: 'loading',           // loading | setup | locked | ready
  email: null,
  online: navigator.onLine,
  sync: { status: hasServer ? 'idle' : 'local', lastAt: null, error: null, pending: 0 },
  needsLogin: false,          // server odhlásil (vypršelo přihlášení) – data jdou dál používat
  toast: null,
  pendingRecovery: null,      // záchranný klíč, který je potřeba ukázat (jednou)
  updateReady: false,         // service worker nainstaloval novou verzi
};
const ls = new Set();
export const onState = (fn) => { ls.add(fn); return () => ls.delete(fn); };
function setState(patch) { Object.assign(state, patch); for (const fn of ls) fn(); }
export function markUpdate() { setState({ updateReady: true }); }
export function toast(text, kind = 'ok') {
  setState({ toast: { text, kind, at: Date.now() } });
  setTimeout(() => { if (state.toast && Date.now() - state.toast.at >= 3900) setState({ toast: null }); }, 4000);
}

let rawKeyForSession = null; // jen v paměti: potřeba ke změně hesla / nového záchranného klíče

async function finishUnlock(raw, remember) {
  const key = await importDataKey(raw);
  rawKeyForSession = raw;
  if (remember) await meta.set('cachedKey', key); else await meta.del('cachedKey');
  await store.unlock(key);
  setState({ phase: 'ready' });
  afterUnlock();
}

export async function boot() {
  const acct = await meta.get('account');
  if (!acct) { setState({ phase: 'setup' }); return; }
  setState({ email: acct.email });
  const cached = await meta.get('cachedKey');
  if (cached) {
    await store.unlock(cached);
    setState({ phase: 'ready' });
    afterUnlock();
  } else setState({ phase: 'locked' });
}

/** První spuštění: nový účet a nový trezor. Vrací záchranný klíč (ukázat jednou). */
export async function createAccount({ email, password, remember }) {
  email = email.trim().toLowerCase();
  let keyring, raw, recoveryText;
  if (hasServer) {
    await server.register(email, password);
    await server.signIn(email, password);
    const existing = await server.fetchKeyring();
    if (existing) throw new Error('Účet už má trezor. Přihlas se.');
    ({ keyring, raw, recoveryText } = await createKeyring(password));
    await server.saveKeyring(keyring);
  } else {
    ({ keyring, raw, recoveryText } = await createKeyring(password));
  }
  await meta.set('account', { email, keyring, createdAt: nowISO() });
  setState({ email, pendingRecovery: recoveryText });
  await finishUnlock(raw, remember);
  return recoveryText;
}
export function ackRecovery() { setState({ pendingRecovery: null }); }
export async function isRemembered() { return !!(await meta.get('cachedKey')); }
/** Zapnout/vypnout pamatování odemčení na tomto zařízení. */
export async function setRemember(on, password) {
  if (!on) { await meta.del('cachedKey'); return; }
  let raw = rawKeyForSession;
  if (!raw) { const acct = await meta.get('account'); raw = await unwrapWithPassword(acct.keyring, password); }
  rawKeyForSession = raw;
  await meta.set('cachedKey', await importDataKey(raw));
}

/** Přihlášení na dalším zařízení (účet už existuje). */
export async function login({ email, password, remember }) {
  email = email.trim().toLowerCase();
  await server.signIn(email, password);
  let keyring = await server.fetchKeyring();
  let recoveryText = null, raw;
  if (!keyring) {
    ({ keyring, raw, recoveryText } = await createKeyring(password));
    await server.saveKeyring(keyring);
  } else raw = await unwrapWithPassword(keyring, password);
  await meta.set('account', { email, keyring, createdAt: nowISO() });
  setState({ email, needsLogin: false, pendingRecovery: recoveryText || null });
  await finishUnlock(raw, remember);
  return recoveryText;
}

/** Odemčení na zařízení, které už účet zná (funguje i bez internetu). */
export async function unlock(password, remember) {
  const acct = await meta.get('account');
  const raw = await unwrapWithPassword(acct.keyring, password);
  await finishUnlock(raw, remember);
  if (hasServer && navigator.onLine) {
    const s = await server.session();
    if (!s) server.signIn(acct.email, password).then(() => { setState({ needsLogin: false }); syncNow(); }).catch(() => setState({ needsLogin: true }));
  }
}
/** Znovu přihlásit k serveru (když vypršelo přihlášení), data zůstávají odemčená. */
export async function relogin(password) {
  const acct = await meta.get('account');
  await server.signIn(acct.email, password);
  setState({ needsLogin: false });
  syncNow();
}
/** Zapomenuté heslo: záchranný klíč + nové heslo. */
export async function recoverAccount({ email, recoveryText, newPassword, remember }) {
  email = email.trim().toLowerCase();
  const bytes = parseRecoveryKey(recoveryText);
  let keyring;
  if (hasServer) {
    await server.recover(email, await recoveryProof(bytes), newPassword);
    await server.signIn(email, newPassword);
    keyring = await server.fetchKeyring();
  } else {
    keyring = (await meta.get('account'))?.keyring;
  }
  if (!keyring) throw new Error('Trezor se nenašel.');
  const raw = await unwrapWithRecovery(keyring, recoveryText);
  const updated = await rewrapWithPassword(keyring, raw, newPassword);
  if (hasServer) await server.saveKeyring(updated);
  await meta.set('account', { email, keyring: updated, createdAt: nowISO() });
  setState({ email, needsLogin: false });
  await finishUnlock(raw, remember);
}

export async function lock() {
  await meta.del('cachedKey');
  rawKeyForSession = null;
  store.lockClear();
  setState({ phase: 'locked' });
}
export async function logoutAndWipe() {
  await server.signOut();
  await clear('items'); await clear('meta');
  try { localStorage.removeItem('zd-auth'); } catch (e) { /* */ }
  rawKeyForSession = null;
  store.lockClear();
  setState({ phase: 'setup', email: null });
}

export async function changePassword(current, next) {
  const acct = await meta.get('account');
  const raw = await unwrapWithPassword(acct.keyring, current);
  const updated = await rewrapWithPassword(acct.keyring, raw, next);
  if (hasServer) {
    if (!(await server.session())) await server.signIn(acct.email, current);
    await server.updateAuthPassword(acct.email, next);
    await server.saveKeyring(updated);
  }
  await meta.set('account', { ...acct, keyring: updated });
  if (await meta.get('cachedKey')) await meta.set('cachedKey', await importDataKey(raw));
}
export async function regenerateRecovery(password) {
  const acct = await meta.get('account');
  const raw = await unwrapWithPassword(acct.keyring, password);
  const { keyring, recoveryText } = await newRecovery(acct.keyring, raw);
  if (hasServer) { if (!(await server.session())) await server.signIn(acct.email, password); await server.saveKeyring(keyring); }
  await meta.set('account', { ...acct, keyring });
  setState({ pendingRecovery: recoveryText });
  return recoveryText;
}

// --- synchronizace
let syncing = false, again = false;
export async function syncNow() {
  if (!hasServer || state.phase !== 'ready') return;
  if (!navigator.onLine) { setState({ online: false, sync: { ...state.sync, status: 'offline' } }); return; }
  if (syncing) { again = true; return; }
  syncing = true;
  setState({ online: true, sync: { ...state.sync, status: 'syncing', error: null } });
  try {
    const s = await server.session();
    if (!s) { setState({ needsLogin: true, sync: { ...state.sync, status: 'login' } }); return; }
    const dirty = await store.dirtyRows();
    if (dirty.length) {
      await server.push(dirty);
      await store.markClean(dirty.map((r) => r.id), dirty);
    }
    await refreshReminders(true);
    const since = (await meta.get('lastPullAt')) || '1970-01-01T00:00:00Z';
    const overlap = new Date(new Date(since).getTime() - 5 * 60000).toISOString();
    const rows = await server.pull(overlap);
    let changed = false, maxAt = since;
    for (const r of rows) { if (await store.applyRemote(r)) changed = true; if (r.updated_at > maxAt) maxAt = r.updated_at; }
    await meta.set('lastPullAt', maxAt);
    if (changed) { store.emit(); await refreshReminders(true); }
    const pending = (await store.dirtyRows()).length;
    setState({ sync: { status: 'ok', lastAt: nowISO(), error: null, pending } });
  } catch (e) {
    console.warn('Synchronizace', e);
    const msg = /JWT|auth|401/i.test(String(e?.message || e)) ? 'login' : 'error';
    setState({ needsLogin: msg === 'login' || state.needsLogin, sync: { ...state.sync, status: msg, error: String(e?.message || e) } });
  } finally {
    syncing = false;
    if (again) { again = false; setTimeout(syncNow, 500); }
  }
}
const syncSoon = debounce(syncNow, 1500);

/**
 * Plán upozornění: kdy má které upozornění opravdu přijít (povolené hodiny, druhy, víkendy).
 * Ukládá se i do zařízení pro service worker; na server jdou jen časy (toServer = true při synchronizaci).
 */
export async function refreshReminders(toServer = false) {
  if (state.phase !== 'ready') return;
  const cfg = notifyCfg();
  const plan = buildPlan(cfg);
  await meta.set('notifyPlan', { at: plan, silent: !!cfg.silent });
  if (!toServer || !hasServer) return;
  const sent = (await meta.get('remindersSent')) || {};
  const up = Object.entries(plan).filter(([id, at]) => sent[id] !== at).map(([id, at]) => ({ id, at }));
  const gone = Object.keys(sent).filter((id) => !plan[id]);
  await server.upsertReminders(up);
  await server.deleteReminders(gone);
  await meta.set('remindersSent', plan);
}
const planSoon = debounce(() => refreshReminders(false).catch(() => {}), 800);
// Hlídač lhůt a automatická upozornění (ranní přehled, onkoboard, příprava, konec dne): po změnách, po odemčení a každou hodinu.
const watcherSoon = debounce(() => { if (state.phase === 'ready') runWatcher().catch((e) => console.warn('Hlídač', e)); }, 2500);
let watcherTimer = null;

// --- upomínky, když je aplikace otevřená (na pozadí je hlídá server a service worker)
async function checkDue() {
  if (state.phase !== 'ready') return;
  const cfg = notifyCfg();
  const plan = buildPlan(cfg);
  const notified = (await meta.get('notified')) || {};
  const now = Date.now();
  const due = [];
  for (const [id, at] of Object.entries(plan)) {
    const t = new Date(at).getTime();
    if (t <= now + 30000 && t > now - 26 * 3600000 && notified[id] !== at) { const o = store.get(id); if (o) due.push(o); notified[id] = at; }
  }
  if (!due.length) return;
  await meta.set('notified', notified);
  toast((due.length === 1 ? 'Upomínka: ' + notifyText(due[0]) : `${due.length} upomínky – podívej se do zápisníku`), 'remind');
  if ('Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) {
    const reg = await navigator.serviceWorker.ready;
    for (const o of due.slice(0, 4)) {
      reg.showNotification('Zuzčin den', { body: notifyText(o), tag: o.id, data: { open: openFor(o) }, silent: !!cfg.silent, icon: 'icons/icon-192.png', badge: 'icons/badge-72.png' });
    }
  }
}
export function openFor(o) {
  if (o.open) return o.open;
  if (o.type === 'event') return '#/kalendar?d=' + toDateInput(new Date(o.start));
  if (o.patient) return '#/pacient/' + o.patient;
  return o.personal ? '#/zapisnik?f=osobni' : '#/zapisnik';
}

let timers = [];
/** Bezpečný režim: minulé spuštění se nedokončilo → automatické výpočty (hlídač, plán upozornění) se vynechají. */
export const safeMode = () => !!window.__zdSafe;
export function leaveSafeMode() { try { localStorage.setItem('zd-boot', 'ok'); } catch (e) { /* nic */ } location.reload(); }
/** Kontrolní bod: když aplikace po odemčení 6 s běží, start se počítá za dokončený. Jinak příště bezpečný režim. */
function bootCheckpoint() {
  try { localStorage.setItem('zd-boot', 'pending:' + Date.now()); } catch (e) { /* nic */ }
  setTimeout(() => { try { localStorage.setItem('zd-boot', 'ok'); } catch (e) { /* nic */ } }, 6000);
}

function afterUnlock() {
  const safe = safeMode();
  bootCheckpoint();
  store.setChangeHook(() => { syncSoon(); if (!safe) { planSoon(); watcherSoon(); } });
  if (!safe) {
    // výpočty až po prvním vykreslení obrazovky
    setTimeout(() => { planSoon(); watcherSoon(); }, 0);
    if (!watcherTimer) watcherTimer = setInterval(watcherSoon, 3600000);
  }
  timers.forEach(clearInterval);
  timers = [setInterval(checkDue, 30000), setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, 60000)];
  checkDue();
  syncNow();
}
window.addEventListener('online', () => { setState({ online: true }); syncNow(); });
window.addEventListener('offline', () => setState({ online: false, sync: { ...state.sync, status: hasServer ? 'offline' : 'local' } }));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { syncNow(); checkDue(); } });

// --- upozornění do telefonu (Web Push)
export function pushSupport() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported';
  return Notification.permission; // default | granted | denied
}
export async function enablePush() {
  if (!('Notification' in window)) throw new Error('Tohle zařízení upozornění nepodporuje. Na iPhonu je potřeba aplikaci nejdřív přidat na plochu.');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Upozornění nejsou povolená. Povol je v nastavení prohlížeče nebo telefonu.');
  if (!hasServer) return 'local';
  const reg = await navigator.serviceWorker.ready;
  const pub = await server.vapidPublicKey();
  const keyBytes = Uint8Array.from(atob(pub.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (pub.length % 4)) % 4)), (c) => c.charCodeAt(0));
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes });
  await server.savePushSubscription(sub);
  await refreshReminders(true).catch(() => {});
  return 'push';
}
export async function testNotification() {
  if (!('Notification' in window) || Notification.permission !== 'granted') throw new Error('Upozornění zatím nejsou zapnutá.');
  const reg = await navigator.serviceWorker.ready;
  await reg.showNotification('Zuzčin den', { body: 'Takhle bude vypadat upomínka. ✓', icon: 'icons/icon-192.png', badge: 'icons/badge-72.png', tag: 'test', silent: !!notifyCfg().silent });
}
/** Vypnout upozornění na tomto zařízení (zruší odběr; povolení v prohlížeči zůstává). */
export async function disablePush() {
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription();
  if (sub) { try { await server.deletePushSubscription(sub.endpoint); } catch (e) { /* */ } await sub.unsubscribe(); }
}
export async function pushSubscribed() {
  try { const reg = await navigator.serviceWorker.ready; return !!(await reg.pushManager.getSubscription()); } catch (e) { return false; }
}

// --- zálohy
export const lastBackupAt = () => meta.get('lastBackupAt');
export async function downloadBackup() {
  const acct = await meta.get('account');
  const payload = await store.backupPayload(acct.keyring, acct.email);
  download(`Zuzcin-den-zaloha-${toDateInput(new Date())}.json`, JSON.stringify(payload));
  await meta.set('lastBackupAt', nowISO());
  setState({});
}
export async function restoreBackup(file, password) {
  const backup = JSON.parse(await file.text());
  if (backup.format !== 'zuzcin-den-zaloha') throw new Error('Tohle není záloha Zuzčina dne.');
  let raw;
  try { raw = await unwrapWithPassword(backup.keyring, password); } catch (e) {
    try { raw = await unwrapWithRecovery(backup.keyring, password); } catch (e2) { throw new Error('Heslo ani záchranný klíč k této záloze nesedí.'); }
  }
  return store.restoreFromBackup(backup, await importDataKey(raw));
}
export const version = CONFIG.version;
