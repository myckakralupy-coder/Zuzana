// Šifrování v zařízení. Server dostane jen zašifrované bloky; klíč zná jen Zuzka (heslo / záchranný klíč).
const enc = new TextEncoder();
const dec = new TextDecoder();
const subtle = crypto.subtle;

export const AUTH_ITER = 200000;   // odvození přihlašovacího tajemství (server nevidí heslo)
export const WRAP_ITER = 300000;   // odvození klíče, kterým se zamyká datový klíč

export function b64(buf) {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
export function unb64(s) { const bin = atob(s); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }
const b64url = (buf) => b64(buf).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const randomBytes = (n) => crypto.getRandomValues(new Uint8Array(n));

async function pbkdf2(password, salt, iterations, bits = 256) {
  const base = await subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, base, bits));
}
async function hkdf(ikm, info, salt = new Uint8Array(32), bits = 256) {
  const base = await subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info: enc.encode(info) }, base, bits));
}
const aesKey = (raw, extractable = false) => subtle.importKey('raw', raw, 'AES-GCM', extractable, ['encrypt', 'decrypt']);

/** Tajemství pro přihlášení na server – odvozené z hesla, server samotné heslo nikdy neuvidí. */
export async function authSecret(email, password) {
  const salt = enc.encode('zuzcin-den/auth/v1/' + email.trim().toLowerCase());
  return 'zd1.' + b64url(await pbkdf2(password, salt, AUTH_ITER));
}

export async function encryptBytes(key, bytes, aad) {
  const iv = randomBytes(12);
  const ct = await subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(aad || '') }, key, bytes);
  return { ct: b64(ct), iv: b64(iv) };
}
export async function decryptBytes(key, ct, iv, aad) {
  return new Uint8Array(await subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv), additionalData: enc.encode(aad || '') }, key, unb64(ct)));
}
export const encryptObj = (key, obj) => encryptBytes(key, enc.encode(JSON.stringify(obj)), obj.id);
export async function decryptObj(key, id, ct, iv) { return JSON.parse(dec.decode(await decryptBytes(key, ct, iv, id))); }
export const importDataKey = (raw) => aesKey(raw, false);

// --- záchranný klíč: 20 náhodných bajtů jako 32 znaků base32 ve skupinách po čtyřech
const B32 = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function toB32(bytes) {
  let bits = 0, val = 0, out = '';
  for (const b of bytes) { val = (val << 8) | b; bits += 8; while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; } }
  if (bits > 0) out += B32[(val << (5 - bits)) & 31];
  return out;
}
function fromB32(text) {
  const clean = text.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, '0').replace(/I/g, '1');
  let bits = 0, val = 0; const out = [];
  for (const ch of clean) {
    const i = B32.indexOf(ch); if (i < 0) throw new Error('Neplatný znak v záchranném klíči');
    val = (val << 5) | i; bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; }
  }
  return new Uint8Array(out);
}
export function makeRecoveryKey() {
  const bytes = randomBytes(20);
  const text = toB32(bytes).match(/.{1,4}/g).join('-');
  return { bytes, text };
}
export function parseRecoveryKey(text) {
  const bytes = fromB32(text);
  if (bytes.length < 20) throw new Error('Záchranný klíč je neúplný');
  return bytes.slice(0, 20);
}
async function recoveryWrapKey(bytes, salt) { return aesKey(await hkdf(bytes, 'zd-recovery-wrap', salt)); }
export async function recoveryProof(bytes) { return b64(await hkdf(bytes, 'zd-recovery-proof')); }
async function sha256b64(text) { return b64(await subtle.digest('SHA-256', enc.encode(text))); }

/** Nový trezor: náhodný datový klíč zamčený heslem i záchranným klíčem. */
export async function createKeyring(password) {
  const raw = randomBytes(32);
  const salt = randomBytes(16);
  const wrapKey = aesKey(await pbkdf2(password, salt, WRAP_ITER));
  const w = await encryptBytes(await wrapKey, raw, 'zd-key');
  const rec = makeRecoveryKey();
  const recSalt = randomBytes(16);
  const rw = await encryptBytes(await recoveryWrapKey(rec.bytes, recSalt), raw, 'zd-key');
  const keyring = {
    version: 1, salt: b64(salt), iterations: WRAP_ITER, wrapped_key: w.ct, wrap_iv: w.iv,
    rec_salt: b64(recSalt), rec_wrapped_key: rw.ct, rec_iv: rw.iv,
    rec_verifier: await sha256b64(await recoveryProof(rec.bytes)),
  };
  return { keyring, raw, recoveryText: rec.text };
}
export async function unwrapWithPassword(keyring, password) {
  const wrapKey = await aesKey(await pbkdf2(password, unb64(keyring.salt), keyring.iterations));
  try { return await decryptBytes(wrapKey, keyring.wrapped_key, keyring.wrap_iv, 'zd-key'); } catch (e) { throw new Error('Špatné heslo'); }
}
export async function unwrapWithRecovery(keyring, recoveryText) {
  const bytes = parseRecoveryKey(recoveryText);
  const k = await recoveryWrapKey(bytes, unb64(keyring.rec_salt));
  try { return await decryptBytes(k, keyring.rec_wrapped_key, keyring.rec_iv, 'zd-key'); } catch (e) { throw new Error('Záchranný klíč nesedí'); }
}
/** Po změně hesla: stejný datový klíč, nově zamčený novým heslem. Záchranný klíč zůstává. */
export async function rewrapWithPassword(keyring, raw, newPassword) {
  const salt = randomBytes(16);
  const wrapKey = await aesKey(await pbkdf2(newPassword, salt, WRAP_ITER));
  const w = await encryptBytes(wrapKey, raw, 'zd-key');
  return { ...keyring, salt: b64(salt), iterations: WRAP_ITER, wrapped_key: w.ct, wrap_iv: w.iv };
}
/** Nový záchranný klíč (starý přestane platit). */
export async function newRecovery(keyring, raw) {
  const rec = makeRecoveryKey();
  const recSalt = randomBytes(16);
  const rw = await encryptBytes(await recoveryWrapKey(rec.bytes, recSalt), raw, 'zd-key');
  return {
    keyring: { ...keyring, rec_salt: b64(recSalt), rec_wrapped_key: rw.ct, rec_iv: rw.iv,
      rec_verifier: await sha256b64(await recoveryProof(rec.bytes)) },
    recoveryText: rec.text,
  };
}
