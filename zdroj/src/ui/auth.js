// První spuštění, přihlášení na dalším zařízení, odemčení, obnova záchranným klíčem.
import { html, useState, Icon, Field, Segmented } from './h.js';
import * as engine from '../engine.js';
import { copyText } from '../util.js';
import { PROFILE_DEFAULTS } from '../data/templates.js';
import { InstallButton } from './telefon.js';
import { platform, isStandalone } from '../install.js';

const MIN = 10;
function strength(p) {
  let s = 0; if (p.length >= MIN) s++; if (p.length >= 14) s++; if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^\w\s]/.test(p)) s++;
  return Math.min(s, 4);
}
function Pw({ value, onInput, label = 'Heslo', auto = 'current-password', show }) {
  return html`<${Field} label=${label}><input type=${show ? 'text' : 'password'} value=${value} onInput=${(e) => onInput(e.target.value)} autocomplete=${auto} /></${Field}>`;
}

export function RecoveryKeyView({ text, onDone }) {
  const [ok, setOk] = useState(false);
  return html`<div class="auth-card">
    <h1><${Icon} n="shield" s=${26} /> Záchranný klíč</h1>
    <p>Když zapomeneš heslo, jen tímto klíčem se dostaneš ke svým datům. Nikdo jiný (ani správce serveru) ho nezná a nedokáže data obnovit.</p>
    <div class="rk">${text}</div>
    <div class="row wrap gap-s">
      <button class="btn" onClick=${async () => engine.toast((await copyText(text)) ? 'Zkopírováno' : 'Nepovedlo se')}><${Icon} n="copy" s=${16} /> Kopírovat</button>
      <button class="btn" onClick=${() => window.print()}><${Icon} n="file" s=${16} /> Vytisknout</button>
    </div>
    <p class="muted small">Vytiskni ho a ulož doma nebo v zamčeném šuplíku. Neukládej ho do e-mailu ani do poznámek v telefonu.</p>
    <label class="check"><input type="checkbox" checked=${ok} onChange=${(e) => setOk(e.target.checked)} /> Klíč mám bezpečně uložený</label>
    <button class="btn primary wide mt" disabled=${!ok} onClick=${onDone}>Pokračovat</button>
  </div>`;
}

export function SetupScreen() {
  const [mode, setMode] = useState(engine.hasServer ? 'novy' : 'novy');
  const [email, setEmail] = useState(PROFILE_DEFAULTS.email);
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [rk, setRk] = useState('');
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [show, setShow] = useState(false);
  const run = async (fn) => { setBusy(true); setErr(''); try { await fn(); } catch (e) { setErr(e.message || String(e)); } setBusy(false); };
  const submit = (e) => {
    e.preventDefault();
    if (mode === 'novy') {
      if (pw.length < MIN) return setErr(`Heslo musí mít aspoň ${MIN} znaků.`);
      if (pw !== pw2) return setErr('Hesla se neshodují.');
      run(() => engine.createAccount({ email, password: pw, remember }));
    } else if (mode === 'prihlasit') run(() => engine.login({ email, password: pw, remember }));
    else {
      if (pw.length < MIN) return setErr(`Nové heslo musí mít aspoň ${MIN} znaků.`);
      run(() => engine.recoverAccount({ email, recoveryText: rk, newPassword: pw, remember }));
    }
  };
  const st = strength(pw);
  return html`<div class="auth"><form class="auth-card" onSubmit=${submit}>
    <div class="brand big"><span class="logo">Z</span><div><b>Zuzčin den</b><span>soukromý pomocník koordinátorky</span></div></div>
    ${engine.hasServer && html`<${Segmented} value=${mode} onChange=${(m) => { setMode(m); setErr(''); }} options=${[['novy', 'Začít'], ['prihlasit', 'Mám účet'], ['obnovit', 'Zapomenuté heslo']]} />`}
    ${mode === 'novy' && html`<p class="muted">${engine.hasServer ? 'Založ si trezor. Data se šifrují přímo v zařízení a na server jdou jen zašifrovaná.' : 'Trezor bude jen v tomto zařízení (server zatím není připojený). Data se šifrují tvým heslem.'}</p>`}
    ${mode === 'prihlasit' && html`<p class="muted">Přihlášení na dalším zařízení (telefon, druhý počítač). Data se stáhnou a rozšifrují tady.</p>`}
    ${mode === 'obnovit' && html`<p class="muted">Zadej záchranný klíč a nastav nové heslo.</p>`}
    ${engine.hasServer && html`<${Field} label="E-mail"><input type="email" value=${email} onInput=${(e) => setEmail(e.target.value)} autocomplete="username" required /></${Field}>`}
    ${mode === 'obnovit' && html`<${Field} label="Záchranný klíč"><input value=${rk} onInput=${(e) => setRk(e.target.value)} placeholder="ABCD-EFGH-…" autocapitalize="characters" /></${Field}>`}
    <${Pw} value=${pw} onInput=${setPw} label=${mode === 'obnovit' ? 'Nové heslo' : 'Heslo'} auto=${mode === 'prihlasit' ? 'current-password' : 'new-password'} show=${show} />
    ${mode !== 'prihlasit' && html`<div class="pw-meter"><i class=${'s' + st} /></div><span class="hint">Aspoň ${MIN} znaků. Dobře funguje věta, např. „Ráno piju kafe se 2 lžičkami!“</span>
      ${mode === 'novy' && html`<${Pw} value=${pw2} onInput=${setPw2} label="Heslo znovu" auto="new-password" show=${show} />`}`}
    <label class="check"><input type="checkbox" checked=${show} onChange=${(e) => setShow(e.target.checked)} /> Ukázat heslo</label>
    <label class="check"><input type="checkbox" checked=${remember} onChange=${(e) => setRemember(e.target.checked)} /> Pamatovat odemčení na tomto zařízení (jen na vlastním zařízení se zámkem obrazovky)</label>
    ${err && html`<p class="err">${err}</p>`}
    <button class="btn primary wide" disabled=${busy}>${busy ? 'Chvilku…' : mode === 'novy' ? 'Založit trezor' : mode === 'prihlasit' ? 'Přihlásit' : 'Obnovit přístup'}</button>
    <p class="muted small center mt">V aplikaci jsou jen kódy pacientů. Jména, rodná čísla a diagnózy zůstávají v Excelu.</p>
    ${platform() !== 'desktop' && !isStandalone() && html`<div class="setup-install">
      <p class="small"><b>Tip:</b> nejdřív si aplikaci přidej na plochu a přihlas se až v ní. Na iPhonu jinak nepůjdou upozornění.</p>
      <${InstallButton} cls="btn" small /></div>`}
  </form></div>`;
}

export function LockScreen() {
  const [pw, setPw] = useState('');
  const [remember, setRemember] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { await engine.unlock(pw, remember); } catch (er) { setErr(er.message || 'Špatné heslo'); }
    setBusy(false);
  };
  return html`<div class="auth"><form class="auth-card narrow" onSubmit=${submit}>
    <div class="brand big"><span class="logo">Z</span><div><b>Zuzčin den</b><span>${engine.state.email || ''}</span></div></div>
    <p class="muted"><${Icon} n="lock" s=${16} /> Aplikace je zamčená. Odemkni ji heslem (funguje i bez internetu).</p>
    <${Pw} value=${pw} onInput=${setPw} />
    <label class="check"><input type="checkbox" checked=${remember} onChange=${(e) => setRemember(e.target.checked)} /> Pamatovat na tomto zařízení</label>
    ${err && html`<p class="err">${err}</p>`}
    <button class="btn primary wide" disabled=${busy || !pw}>${busy ? 'Odemykám…' : 'Odemknout'}</button>
    <button type="button" class="link mt" onClick=${() => { if (confirm('Odhlásit a smazat data z tohoto zařízení? Na serveru a v ostatních zařízeních zůstanou.')) engine.logoutAndWipe(); }}>Jiný účet / zapomenuté heslo</button>
  </form></div>`;
}

export function ReloginBanner() {
  const [pw, setPw] = useState('');
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState('');
  if (!open) return html`<div class="banner warn"><${Icon} n="cloudoff" s=${18} /> Přihlášení k serveru vypršelo. Data se ukládají v zařízení a odešlou se po přihlášení.
    <button class="btn sm" onClick=${() => setOpen(true)}>Přihlásit</button></div>`;
  return html`<form class="banner warn" onSubmit=${async (e) => { e.preventDefault(); try { await engine.relogin(pw); setOpen(false); } catch (er) { setErr(er.message); } }}>
    <input type="password" placeholder="Heslo" value=${pw} onInput=${(e) => setPw(e.target.value)} autocomplete="current-password" />
    <button class="btn sm primary">Přihlásit</button>${err && html`<span class="err">${err}</span>`}</form>`;
}
