// Nastavení: profil, důležitá čísla, synchronizace, upozornění, zálohy, zabezpečení, instalace.
import { html, useState, useEffect, useData, Icon, Card, Field, PageHead, Modal } from './h.js';
import * as store from '../store.js';
import * as engine from '../engine.js';
import { meta } from '../db.js';
import { HOSP_NUMBERS, HOSP_GROUPS, lineToPhone, telHref } from '../kb/numbers.js';
import { PROFILE_DEFAULTS } from '../data/templates.js';
import { fmtWhen, fmtDate } from '../util.js';
import { getKB } from '../kb/load.js';

const settings = () => store.single('settings') || {};

export function NumbersPage({ params }) {
  useData();
  const s = settings();
  const [vals, setVals] = useState({ ...(s.numbers || {}) });
  const [dirty, setDirty] = useState(false);
  useEffect(() => { if (params.k) setTimeout(() => { const el = document.getElementById('n-' + params.k); if (el) { el.focus(); el.scrollIntoView({ block: 'center' }); } }, 50); }, []);
  const save = async () => { await store.saveSingle('settings', { numbers: Object.fromEntries(Object.entries(vals).filter(([, v]) => v && v.trim())) }); setDirty(false); engine.toast('Čísla uložena'); };
  const filled = HOSP_NUMBERS.filter((n) => (vals[n.key] || n.def)).length;
  return html`<div class="page">
    <${PageHead} title="Důležitá čísla" sub=${`Interní čísla FN Motol pro postupy v Příručce. Vyplněno ${filled} z ${HOSP_NUMBERS.length}. Čtyřmístnou linku převedu na celé číslo sama.`} backTo="/nastaveni"
      actions=${html`<button class="btn primary" disabled=${!dirty} onClick=${save}>Uložit</button>`} />
    ${HOSP_GROUPS.map(([g, gl]) => html`<${Card} title=${gl}>
      <div class="num-list">${HOSP_NUMBERS.filter((n) => n.g === g).map((n) => html`<div class=${'num-row' + (params.k === n.key ? ' hl' : '')}>
        <label for=${'n-' + n.key}><b>${n.label}</b>${n.hint && html`<span class="muted small">${n.hint}</span>`}</label>
        <div class="row gap-s"><input id=${'n-' + n.key} inputmode="tel" value=${vals[n.key] || ''} placeholder=${n.def ? n.def + ' (veřejné)' : 'nevyplněno'}
          onInput=${(e) => { setVals({ ...vals, [n.key]: e.target.value }); setDirty(true); }} />
          ${(vals[n.key] || n.def) && html`<a class="icon-btn" href=${telHref(vals[n.key] || n.def)} title=${lineToPhone(vals[n.key] || n.def)}><${Icon} n="phone" s=${18} /></a>`}</div>
      </div>`)}</div></${Card}>`)}
    <div class="row end"><button class="btn primary" disabled=${!dirty} onClick=${save}>Uložit</button></div>
  </div>`;
}

function Profile() {
  const p = { ...PROFILE_DEFAULTS, ...(settings().profile || {}) };
  const [v, setV] = useState(p);
  const save = async () => { await store.saveSingle('settings', { profile: v, vocative: v.osloveni }); engine.toast('Uloženo'); };
  const F = (k, l) => html`<${Field} label=${l}><input value=${v[k] || ''} onInput=${(e) => setV({ ...v, [k]: e.target.value })} /></${Field}>`;
  return html`<${Card} title="Můj profil" icon="users">
    <p class="muted small">Používá se v pozdravu a v šablonách.</p>
    <div class="grid2">${F('jmeno', 'Jméno')}${F('osloveni', 'Oslovení v aplikaci')}${F('role', 'Pozice')}${F('pracoviste', 'Pracoviště')}${F('linka', 'Linka')}${F('email', 'Pracovní e-mail')}</div>
    <button class="btn primary" onClick=${save}>Uložit profil</button></${Card}>`;
}

function SyncCard() {
  const st = engine.state;
  const label = { local: 'Jen v tomto zařízení (server zatím není připojený)', idle: 'Připraveno', syncing: 'Synchronizuji…', ok: 'Synchronizováno',
    offline: 'Offline – změny se odešlou po připojení', error: 'Chyba synchronizace', login: 'Je potřeba se znovu přihlásit' }[st.sync.status] || st.sync.status;
  return html`<${Card} title="Synchronizace" icon="cloud">
    <p><b>${label}</b>${st.sync.lastAt ? html` · naposledy ${fmtWhen(st.sync.lastAt)}` : ''}</p>
    ${st.sync.error && html`<p class="muted small">${st.sync.error}</p>`}
    <p class="muted small">Účet: ${st.email || '—'} · Položek v trezoru: ${store.count()}</p>
    ${engine.hasServer && html`<button class="btn" onClick=${() => engine.syncNow()}><${Icon} n="sync" s=${16} /> Synchronizovat teď</button>`}
  </${Card}>`;
}

function NotifyCard() {
  const [st, setSt] = useState(engine.pushSupport());
  const [busy, setBusy] = useState(false);
  const enable = async () => { setBusy(true); try { const r = await engine.enablePush(); engine.toast(r === 'push' ? 'Upozornění zapnutá i na pozadí' : 'Upozornění zapnutá, když je aplikace otevřená'); } catch (e) { engine.toast(e.message, 'warn'); } setSt(engine.pushSupport()); setBusy(false); };
  return html`<${Card} title="Upozornění na upomínky" icon="bell">
    ${st === 'unsupported' ? html`<p>Tento prohlížeč upozornění nepodporuje. Na iPhonu nejdřív přidej aplikaci na plochu (viz Instalace) a otevři ji odtamtud.</p>`
      : st === 'granted' ? html`<p>Upozornění jsou povolená. ${engine.hasServer ? 'Upomínky přijdou i při zavřené aplikaci.' : 'Bez serveru přijdou jen při otevřené aplikaci.'}</p>
        <div class="row gap-s"><button class="btn" onClick=${() => engine.testNotification()}>Vyzkoušet</button>${engine.hasServer && html`<button class="btn ghost" onClick=${enable} disabled=${busy}>Obnovit na tomto zařízení</button>`}</div>`
      : st === 'denied' ? html`<p>Upozornění jsou v prohlížeči zakázaná. Povol je v nastavení prohlížeče nebo telefonu pro tuto stránku.</p>`
      : html`<p>Zapni upozornění, ať ti upomínky přijdou do telefonu nebo počítače. Na server jde jen čas upomínky, ne její text.</p><button class="btn primary" onClick=${enable} disabled=${busy}>Zapnout upozornění</button>`}
  </${Card}>`;
}

function BackupCard() {
  const [last, setLast] = useState(null);
  const [restore, setRestore] = useState(false);
  useEffect(() => { engine.lastBackupAt().then(setLast); }, []);
  return html`<${Card} title="Zálohy" icon="download">
    <p class="muted small">${engine.hasServer ? 'Data jsou v každém zařízení i na serveru, server si dělá denní kopie. ' : ''}Navíc si jednou za měsíc stáhni šifrovanou zálohu (otevře ji jen tvoje heslo nebo záchranný klíč).</p>
    <p>Poslední záloha do souboru: <b>${last ? fmtDate(new Date(last)) : 'zatím žádná'}</b></p>
    <div class="row wrap gap-s"><button class="btn primary" onClick=${async () => { await engine.downloadBackup(); setLast(new Date().toISOString()); }}><${Icon} n="download" s=${16} /> Stáhnout zálohu</button>
      <button class="btn ghost" onClick=${() => setRestore(true)}><${Icon} n="upload" s=${16} /> Obnovit ze zálohy</button></div>
    ${restore && html`<${RestoreModal} onClose=${() => setRestore(false)} />`}
  </${Card}>`;
}
function RestoreModal({ onClose }) {
  const [file, setFile] = useState(null);
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const go = async () => { setBusy(true); setErr(''); try { const r = await engine.restoreBackup(file, pw); engine.toast(`Obnoveno ${r.added} položek, ${r.skipped} beze změny`); onClose(); } catch (e) { setErr(e.message); } setBusy(false); };
  return html`<${Modal} title="Obnovit ze zálohy" onClose=${onClose} footer=${html`<span class="grow" /><button class="btn ghost" onClick=${onClose}>Zrušit</button><button class="btn primary" disabled=${!file || !pw || busy} onClick=${go}>Obnovit</button>`}>
    <p class="muted small">Doplní se položky, které chybí nebo jsou v záloze novější. Nic se nemaže.</p>
    <${Field} label="Soubor zálohy (.json)"><input type="file" accept=".json,application/json" onChange=${(e) => setFile(e.target.files[0])} /></${Field}>
    <${Field} label="Heslo k záloze nebo záchranný klíč"><input type="password" value=${pw} onInput=${(e) => setPw(e.target.value)} /></${Field}>
    ${err && html`<p class="err">${err}</p>`}
  </${Modal}>`;
}

function SecurityCard() {
  const [rem, setRem] = useState(null);
  const [modal, setModal] = useState(null);
  useEffect(() => { engine.isRemembered().then(setRem); }, []);
  return html`<${Card} title="Zabezpečení" icon="lock">
    <label class="check"><input type="checkbox" checked=${!!rem} onChange=${async (e) => {
      try { await engine.setRemember(e.target.checked); setRem(e.target.checked); engine.toast(e.target.checked ? 'Odemčení se pamatuje' : 'Při dalším otevření bude potřeba heslo'); }
      catch (er) { setModal({ t: 'remember' }); }
    }} /> Pamatovat odemčení na tomto zařízení</label>
    <p class="muted small">Zapni jen na svém telefonu nebo počítači se zámkem obrazovky. Na sdíleném počítači nech vypnuté.</p>
    <div class="row wrap gap-s">
      <button class="btn" onClick=${() => engine.lock()}><${Icon} n="lock" s=${16} /> Zamknout teď</button>
      <button class="btn ghost" onClick=${() => setModal({ t: 'pw' })}>Změnit heslo</button>
      <button class="btn ghost" onClick=${() => setModal({ t: 'rk' })}>Nový záchranný klíč</button>
    </div>
    ${modal && html`<${SecModal} kind=${modal.t} onClose=${() => { setModal(null); engine.isRemembered().then(setRem); }} />`}
  </${Card}>`;
}
function SecModal({ kind, onClose }) {
  const [a, setA] = useState(''), [b, setB] = useState(''), [c, setC] = useState('');
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true); setErr('');
    try {
      if (kind === 'pw') { if (b.length < 10) throw new Error('Nové heslo musí mít aspoň 10 znaků.'); if (b !== c) throw new Error('Hesla se neshodují.'); await engine.changePassword(a, b); engine.toast('Heslo změněno'); onClose(); }
      else if (kind === 'rk') { await engine.regenerateRecovery(a); onClose(); }
      else { await engine.setRemember(true, a); engine.toast('Odemčení se pamatuje'); onClose(); }
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const title = kind === 'pw' ? 'Změnit heslo' : kind === 'rk' ? 'Nový záchranný klíč' : 'Pamatovat odemčení';
  return html`<${Modal} title=${title} onClose=${onClose} footer=${html`<span class="grow" /><button class="btn ghost" onClick=${onClose}>Zrušit</button><button class="btn primary" disabled=${busy || !a} onClick=${go}>Potvrdit</button>`}>
    ${kind === 'rk' && html`<p class="muted small">Starý záchranný klíč přestane platit.</p>`}
    <${Field} label="Současné heslo"><input type="password" value=${a} onInput=${(e) => setA(e.target.value)} autocomplete="current-password" /></${Field}>
    ${kind === 'pw' && html`<${Field} label="Nové heslo"><input type="password" value=${b} onInput=${(e) => setB(e.target.value)} autocomplete="new-password" /></${Field}>
      <${Field} label="Nové heslo znovu"><input type="password" value=${c} onInput=${(e) => setC(e.target.value)} autocomplete="new-password" /></${Field}>`}
    ${err && html`<p class="err">${err}</p>`}
  </${Modal}>`;
}

function InstallCard() {
  return html`<${Card} title="Instalace do telefonu a počítače" icon="download">
    <ul class="install">
      <li><b>iPhone:</b> otevři adresu aplikace v Safari → tlačítko Sdílet → Přidat na plochu. Upozornění fungují jen z ikony na ploše.</li>
      <li><b>Android:</b> v Chrome menu ⋮ → Nainstalovat aplikaci (nebo Přidat na plochu).</li>
      <li><b>Počítač:</b> v Edge nebo Chrome ikona instalace vpravo v adresním řádku.</li>
    </ul>
    <p class="muted small">Po instalaci funguje aplikace i bez internetu včetně celé Příručky.</p>
  </${Card}>`;
}

export function NastaveniPage() {
  useData();
  const kb = getKB();
  const filled = HOSP_NUMBERS.filter((n) => (settings().numbers || {})[n.key]).length;
  return html`<div class="page">
    <${PageHead} title="Nastavení" />
    <div class="dash">
      <div class="col">
        <${Card} title="Důležitá čísla v nemocnici" icon="phone" action=${html`<a class="btn sm primary" href="#/nastaveni/cisla">Upravit</a>`}>
          <p>Resuscitační tým, ostraha, lékař ve službě, sociální pracovnice… V Příručce se z nich stanou tlačítka pro volání.</p>
          <p class="muted small">Vlastních čísel: ${filled}. Prázdná čísla se v postupech ukazují jako „doplň číslo“.</p>
        </${Card}>
        <${Profile} />
        <${NotifyCard} />
        <${InstallCard} />
      </div>
      <div class="col">
        <${SyncCard} />
        <${BackupCard} />
        <${SecurityCard} />
        <${Card} title="O aplikaci" icon="info">
          <p class="muted small">Zuzčin den · verze ${engine.version}${kb ? ` · Příručka ${kb.entries.length} hesel, ${kb.glossary.length} pojmů, ${kb.contacts.length} kontaktů` : ''}</p>
          <p class="muted small">Data se šifrují v zařízení (AES-256). Server vidí jen zašifrované bloky a časy upomínek.</p>
          <button class="btn ghost danger" onClick=${() => { if (confirm('Odhlásit a smazat všechna data z tohoto zařízení? Na serveru a v ostatních zařízeních zůstanou.')) engine.logoutAndWipe(); }}><${Icon} n="logout" s=${16} /> Odhlásit a vymazat toto zařízení</button>
        </${Card}>
      </div>
    </div>
  </div>`;
}
