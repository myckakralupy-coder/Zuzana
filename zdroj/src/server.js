// Spojení se serverem (Supabase). Na server jdou jen zašifrované bloky a časy upomínek.
import { createClient } from '@supabase/supabase-js';
import { CONFIG } from './config.js';
import { authSecret } from './crypto.js';

export const hasServer = !!(CONFIG.supabaseUrl && CONFIG.supabaseKey);
export const sb = hasServer
  ? createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'zd-auth', detectSessionInUrl: false },
    })
  : null;

async function callFn(name, body) {
  const r = await fetch(`${CONFIG.supabaseUrl}/functions/v1/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: CONFIG.supabaseKey },
    body: JSON.stringify(body),
  });
  let data = {};
  try { data = await r.json(); } catch (e) { /* prázdná odpověď */ }
  if (!r.ok) {
    const msg = {
      not_allowed: 'Tenhle e-mail nemá povolený přístup. Použij ten, který je nastavený pro aplikaci.',
      exists: 'Účet s tímto e-mailem už existuje. Přihlas se.',
      bad_proof: 'Záchranný klíč nesedí.',
      no_user: 'Účet s tímto e-mailem neexistuje.',
    }[data.error] || 'Server teď neodpovídá. Zkus to prosím znovu.';
    throw new Error(msg);
  }
  return data;
}

export async function register(email, password) {
  return callFn('register', { email: email.trim().toLowerCase(), password: await authSecret(email, password) });
}
export async function recover(email, proof, newPassword) {
  return callFn('recover', { email: email.trim().toLowerCase(), proof, password: await authSecret(email, newPassword) });
}
export async function signIn(email, password) {
  const { data, error } = await sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: await authSecret(email, password) });
  if (error) throw new Error(/invalid/i.test(error.message) ? 'Špatný e-mail nebo heslo.' : 'Přihlášení se nepovedlo: ' + error.message);
  return data.session;
}
export async function session() {
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session;
}
export async function signOut() { if (sb) await sb.auth.signOut().catch(() => {}); }
export async function updateAuthPassword(email, newPassword) {
  const { error } = await sb.auth.updateUser({ password: await authSecret(email, newPassword) });
  if (error) throw new Error('Změna hesla na serveru se nepovedla: ' + error.message);
}

// --- trezor (zamčené klíče)
export async function fetchKeyring() {
  const { data, error } = await sb.from('keyring').select('*').maybeSingle();
  if (error) throw error;
  return data;
}
export async function saveKeyring(k) {
  const { data: u } = await sb.auth.getUser();
  if (!u || !u.user) throw new Error('Nejsi přihlášená k serveru.');
  const row = { ...k, user_id: u.user.id, updated_at: new Date().toISOString() };
  delete row.created_at;
  const { error } = await sb.from('keyring').upsert(row, { onConflict: 'user_id' });
  if (error) throw error;
}

// --- položky
export async function pull(sinceISO) {
  const out = [];
  let from = 0;
  for (;;) {
    const { data, error } = await sb.from('vault_items')
      .select('id,ciphertext,iv,deleted,client_modified_at,updated_at')
      .gt('updated_at', sinceISO).order('updated_at', { ascending: true }).range(from, from + 499);
    if (error) throw error;
    out.push(...data);
    if (data.length < 500) break;
    from += 500;
  }
  return out;
}
export async function push(rows) {
  for (let i = 0; i < rows.length; i += 200) {
    const chunk = rows.slice(i, i + 200).map((r) => ({
      id: r.id, ciphertext: r.ct || '', iv: r.iv || '', deleted: !!r.deleted, client_modified_at: r.modifiedAt,
    }));
    // klíč je (uživatel, id): stejné ID (nastavení, automatická upozornění) může mít víc lidí
    const { error } = await sb.from('vault_items').upsert(chunk, { onConflict: 'user_id,id' });
    if (error) throw error;
  }
}

// --- upomínky (na serveru jen čas, ne text)
export async function upsertReminders(list) {
  if (!list.length) return;
  const { error } = await sb.from('reminders').upsert(list.map((r) => ({ item_id: r.id, remind_at: r.at })), { onConflict: 'user_id,item_id' });
  if (error) throw error;
}
export async function deleteReminders(ids) {
  if (!ids.length) return;
  const { error } = await sb.from('reminders').delete().in('item_id', ids);
  if (error) throw error;
}

// --- upozornění do telefonu
export async function vapidPublicKey() {
  const { data, error } = await sb.rpc('vapid_public_key');
  if (error) throw error;
  return data;
}
export async function savePushSubscription(sub) {
  const j = sub.toJSON();
  const { error } = await sb.from('push_subscriptions').upsert(
    { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, device: navigator.userAgent.slice(0, 120) },
    { onConflict: 'endpoint' });
  if (error) throw error;
}
export async function deletePushSubscription(endpoint) {
  await sb.from('push_subscriptions').delete().eq('endpoint', endpoint);
}
