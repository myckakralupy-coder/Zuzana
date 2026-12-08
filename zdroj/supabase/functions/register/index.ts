// Registrace jen pro e-maily z allowlistu. Heslo přichází už odvozené v zařízení (server nezná skutečné heslo).
// Uživatel se vytvoří rovnou jako potvrzený, protože výchozí e-maily Supabase chodí jen členům týmu.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, apikey, authorization', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  let body: { email?: string; password?: string };
  try { body = await req.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  if (!email || !password.startsWith('zd1.') || password.length < 40) return json({ error: 'bad_request' }, 400);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { data: allowed } = await admin.from('allowlist').select('email').eq('email', email).maybeSingle();
  if (!allowed) return json({ error: 'not_allowed' }, 403);

  const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) {
    if (/already|exists|registered/i.test(error.message)) return json({ error: 'exists' }, 409);
    return json({ error: 'server' }, 500);
  }
  return json({ ok: true });
});
