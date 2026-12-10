// Každou minutu (pg_cron) pošle prázdné upozornění zařízením, kterým nastala upomínka.
// Obsah upomínky server nezná: service worker v telefonu si ji rozšifruje sám.
// Web Push bez obsahu = stačí podepsaný JWT (VAPID), žádné šifrování těla.
// Tajné hodnoty jsou jen ve Vaultu databáze (čte je služební role); klíče VAPID si funkce při prvním běhu vytvoří sama.
import { createClient } from 'npm:@supabase/supabase-js@2';

const b64url = (u8: Uint8Array) => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)), (c) => c.charCodeAt(0));

type Admin = ReturnType<typeof createClient>;

async function secret(admin: Admin, name: string): Promise<string | null> {
  const { data, error } = await admin.rpc('zd_get_secret', { p_name: name });
  if (error) throw new Error('secret: ' + error.message);
  return (data as string) || null;
}

/** Vrátí {pub (base64url bodu P-256), key (CryptoKey pro podpis)}. Při prvním běhu klíče vytvoří a uloží. */
async function vapid(admin: Admin) {
  let jwkText = await secret(admin, 'zd_vapid_private_jwk');
  if (!jwkText) {
    const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const jwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
    jwkText = JSON.stringify(jwk);
    const { error: e1 } = await admin.rpc('zd_set_secret', { p_name: 'zd_vapid_private_jwk', p_value: jwkText });
    if (e1) throw new Error('save key: ' + e1.message);
    const pub = b64url(new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey)));
    const { error: e2 } = await admin.from('app_config').upsert({ key: 'vapid_public', value: pub });
    if (e2) throw new Error('save pub: ' + e2.message);
  }
  const jwk = JSON.parse(jwkText);
  const key = await crypto.subtle.importKey('jwk', { ...jwk, key_ops: ['sign'] }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const pub = b64url(new Uint8Array([4, ...fromB64url(jwk.x), ...fromB64url(jwk.y)]));
  return { key, pub };
}

async function vapidJwt(key: CryptoKey, aud: string, subject: string) {
  const enc = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));
  const unsigned = enc({ typ: 'JWT', alg: 'ES256' }) + '.' + enc({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject });
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(unsigned)));
  return unsigned + '.' + b64url(sig);
}

Deno.serve(async (req) => {
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  try {
    const expected = await secret(admin, 'zd_cron_secret');
    if (!expected || req.headers.get('x-cron-secret') !== expected) return new Response('forbidden', { status: 403 });
    const { key, pub } = await vapid(admin);
    const now = new Date();
    const cutoff = new Date(now.getTime() + 30000).toISOString();
    const { data: due, error } = await admin.from('reminders').select('item_id,user_id,remind_at')
      .is('sent_at', null).lte('remind_at', cutoff)
      .gte('remind_at', new Date(now.getTime() - 24 * 3600000).toISOString()).limit(500);
    if (error) throw new Error(error.message);
    if (!due?.length) return new Response(JSON.stringify({ due: 0 }), { headers: { 'Content-Type': 'application/json' } });

    const { data: cfg } = await admin.from('app_config').select('value').eq('key', 'vapid_subject').maybeSingle();
    const subject = (cfg && cfg.value) || Deno.env.get('SUPABASE_URL')!;
    const users = [...new Set(due.map((d) => d.user_id))];
    const { data: subs } = await admin.from('push_subscriptions').select('id,user_id,endpoint').in('user_id', users);
    let sent = 0, failed = 0;
    for (const s of subs || []) {
      try {
        const jwt = await vapidJwt(key, new URL(s.endpoint).origin, subject);
        const r = await fetch(s.endpoint, { method: 'POST', headers: { TTL: '3600', Urgency: 'high', Authorization: `vapid t=${jwt}, k=${pub}`, 'Content-Length': '0' } });
        if (r.status === 404 || r.status === 410) await admin.from('push_subscriptions').delete().eq('id', s.id);
        else if (r.ok) { sent++; await admin.from('push_subscriptions').update({ last_ok_at: now.toISOString() }).eq('id', s.id); }
        else failed++;
      } catch { failed++; }
    }
    // Odeslané označit po uživatelích (stejné ID upomínky může mít víc lidí) a jen ty, které opravdu nastaly.
    const byUser = new Map<string, string[]>();
    for (const d of due) byUser.set(d.user_id, [...(byUser.get(d.user_id) || []), d.item_id]);
    for (const [uid, ids] of byUser) {
      await admin.from('reminders').update({ sent_at: now.toISOString() })
        .eq('user_id', uid).in('item_id', ids).is('sent_at', null).lte('remind_at', cutoff);
    }
    return new Response(JSON.stringify({ due: due.length, sent, failed }), { headers: { 'Content-Type': 'application/json' } });
  } catch (e) {
    console.error(e);
    return new Response('error', { status: 500 });
  }
});
