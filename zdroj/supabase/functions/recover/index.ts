// Obnova přístupu záchranným klíčem: zařízení pošle „důkaz“ odvozený ze záchranného klíče (ne klíč samotný).
// Server porovná jeho otisk s uloženým rec_verifier a nastaví nové (odvozené) heslo.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, apikey, authorization', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const b64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf)));

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  let body: { email?: string; proof?: string; password?: string };
  try { body = await req.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const email = String(body.email || '').trim().toLowerCase();
  const proof = String(body.proof || '');
  const password = String(body.password || '');
  if (!email || proof.length < 20 || !password.startsWith('zd1.')) return json({ error: 'bad_request' }, 400);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  // najít uživatele podle e-mailu (malá instalace = jedna stránka uživatelů stačí)
  const { data: list, error: le } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (le) return json({ error: 'server' }, 500);
  const user = list.users.find((u) => (u.email || '').toLowerCase() === email);
  // stejná odpověď pro neexistující účet i špatný klíč + malá prodleva proti zkoušení
  await new Promise((r) => setTimeout(r, 600));
  if (!user) return json({ error: 'bad_proof' }, 403);
  const { data: kr } = await admin.from('keyring').select('rec_verifier').eq('user_id', user.id).maybeSingle();
  const digest = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(proof)));
  if (!kr || kr.rec_verifier !== digest) return json({ error: 'bad_proof' }, 403);
  const { error } = await admin.auth.admin.updateUserById(user.id, { password });
  if (error) return json({ error: 'server' }, 500);
  return json({ ok: true });
});
