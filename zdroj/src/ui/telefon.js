// Telefon: instalace na plochu, zapnutí upozornění a jejich nastavení (od–do, víkendy, druhy, tichá), nová verze.
import { html, useState, useEffect, useData, Icon, Modal, Card, Field, PageHead, Segmented } from './h.js';
import * as store from '../store.js';
import * as engine from '../engine.js';
import { isStandalone, platform, canPrompt, promptInstall, onInstallChange, iosNotSafari } from '../install.js';
import { notifyCfg, NOTIFY_TYPES, buildPlan } from '../agenda.js';
import { fmtWhen, plural } from '../util.js';

function useInstallState() {
  const [, force] = useState(0);
  useEffect(() => onInstallChange(() => force((x) => x + 1)), []);
  return { standalone: isStandalone(), prompt: canPrompt(), pf: platform() };
}

// ---------- instalace
export function InstallHelp({ onClose }) {
  const [tab, setTab] = useState(platform());
  return html`<${Modal} title="Přidat aplikaci na plochu" onClose=${onClose} footer=${html`<span class="grow" /><button type="button" class="btn primary" onClick=${onClose}>Rozumím</button>`}>
    <${Segmented} small value=${tab} onChange=${setTab} options=${[['ios', 'iPhone'], ['android', 'Android'], ['desktop', 'Počítač']]} />
    ${tab === 'ios' && html`
      ${iosNotSafari() && html`<p class="pt-warn mt-s"><${Icon} n="alert" s=${16} /> Otevři tuhle stránku v <b>Safari</b>. V jiném prohlížeči na iPhonu to nejde.</p>`}
      <ol class="install-steps">
        <li>Dole v Safari klepni na <b>Sdílet</b> <span class="ico-inline"><${Icon} n="share" s=${18} /></span> – čtvereček se šipkou nahoru.</li>
        <li>Sjeď v nabídce níž a vyber <b>Přidat na plochu</b> <span class="ico-inline"><${Icon} n="plussq" s=${18} /></span>.</li>
        <li>Vpravo nahoře klepni na <b>Přidat</b>.</li>
        <li>Od teď otevírej aplikaci z ikony <b>Zuzčin den</b> na ploše. Jen tak na iPhonu chodí upozornění.</li>
      </ol>
      <p class="muted small">Aplikace na ploše má vlastní úložiště. Při prvním otevření z plochy se přihlas (Mám účet), data se stáhnou ze serveru.</p>`}
    ${tab === 'android' && html`<ol class="install-steps">
        <li>Otevři tuhle stránku v <b>Chrome</b>.</li>
        <li>Vpravo nahoře klepni na <b>⋮</b> <span class="ico-inline"><${Icon} n="dots" s=${18} /></span>.</li>
        <li>Vyber <b>Přidat na plochu</b> nebo <b>Nainstalovat aplikaci</b> a potvrď.</li>
        <li>Aplikace se objeví na ploše jako ikona <b>Zuzčin den</b>.</li>
      </ol>`}
    ${tab === 'desktop' && html`<ol class="install-steps">
        <li>V <b>Chrome</b> nebo <b>Edge</b> klikni vpravo v adresním řádku na ikonu instalace (monitor se šipkou), případně menu ⋮ → <b>Nainstalovat Zuzčin den</b>.</li>
        <li>Potvrď <b>Instalovat</b>. Aplikace se objeví v nabídce Start a dá se připnout na lištu.</li>
      </ol>`}
  </${Modal}>`;
}

export function InstallButton({ label = 'Přidat na plochu', cls = 'btn primary', small = false }) {
  const st = useInstallState();
  const [help, setHelp] = useState(false);
  if (st.standalone) return html`<span class="okc small"><${Icon} n="check" s=${16} /> Aplikace je na ploše</span>`;
  const click = async () => {
    if (canPrompt()) { const r = await promptInstall(); if (r === 'accepted') engine.toast('Aplikace se přidává na plochu ✓'); }
    else setHelp(true);
  };
  return html`<button type="button" class=${cls + (small ? ' sm' : '')} onClick=${click}><${Icon} n="mobile" s=${18} /> ${label}</button>
    ${help && html`<${InstallHelp} onClose=${() => setHelp(false)} />`}`;
}

// ---------- upozornění
/** Stav upozornění na tomto zařízení: off | on | unsupported | ios-install | denied */
export function usePushState() {
  const [perm, setPerm] = useState(engine.pushSupport());
  const [sub, setSub] = useState(null);
  const refresh = async () => { setPerm(engine.pushSupport()); setSub(engine.hasServer ? await engine.pushSubscribed() : true); };
  useEffect(() => { refresh(); }, []);
  let status = 'off';
  if (perm === 'unsupported') status = platform() === 'ios' && !isStandalone() ? 'ios-install' : 'unsupported';
  else if (perm === 'denied') status = 'denied';
  else if (perm === 'granted' && sub !== false) status = 'on';
  return { status, refresh, loading: sub === null && perm === 'granted' };
}

export function NotifyButton({ onDone, wide = false, label = 'Zapnout upozornění' }) {
  const [busy, setBusy] = useState(false);
  const enable = async () => {
    setBusy(true);
    try { const r = await engine.enablePush(); engine.toast(r === 'push' ? 'Upozornění jsou zapnutá ✓' : 'Upozornění zapnutá (přijdou, když je aplikace otevřená)'); }
    catch (e) { engine.toast(e.message || String(e), 'warn'); }
    setBusy(false); onDone && onDone();
  };
  return html`<button type="button" class=${'btn primary' + (wide ? ' wide' : '')} onClick=${enable} disabled=${busy}><${Icon} n="bell" s=${18} /> ${busy ? 'Zapínám…' : label}</button>`;
}

/** Ovládání na tomto zařízení: tlačítko, stav, zkouška, vypnutí. */
export function NotifyControl() {
  const ps = usePushState();
  const [busy, setBusy] = useState(false);
  if (ps.status === 'ios-install') return html`<div class="notify-state warn"><p><b>Na iPhonu chodí upozornění jen z aplikace na ploše.</b> Nejdřív ji přidej na plochu, otevři ji z ikony a pak tady zapni upozornění.</p><${InstallButton} /></div>`;
  if (ps.status === 'unsupported') return html`<p class="notify-state">Tento prohlížeč upozornění neumí. Zkus Chrome, Edge nebo Safari (na iPhonu z plochy).</p>`;
  if (ps.status === 'denied') return html`<div class="notify-state warn"><p><b>Upozornění jsou pro tuhle aplikaci zakázaná</b> v nastavení telefonu nebo prohlížeče.</p>
    <p class="muted small">${platform() === 'ios' ? 'iPhone: Nastavení → Oznámení → Zuzčin den → Povolit oznámení.' : platform() === 'android' ? 'Android: podrž ikonu aplikace → Informace o aplikaci → Oznámení → povolit. V Chrome: zámek vedle adresy → Oprávnění → Oznámení.' : 'V prohlížeči klikni na zámek vedle adresy → Oznámení → Povolit. Pak stránku obnov.'}</p></div>`;
  if (ps.status === 'on') return html`<div class="notify-state ok"><p><${Icon} n="check" s=${18} /> <b>Upozornění jsou na tomto zařízení zapnutá.</b> ${engine.hasServer ? 'Přijdou i při zavřené aplikaci.' : 'Bez serveru přijdou jen při otevřené aplikaci.'}</p>
    <div class="row wrap gap-s"><button class="btn" onClick=${async () => { try { await engine.testNotification(); } catch (e) { engine.toast(e.message, 'warn'); } }}>Vyzkoušet</button>
      ${engine.hasServer && html`<button class="btn ghost" disabled=${busy} onClick=${async () => { setBusy(true); try { await engine.disablePush(); engine.toast('Upozornění na tomto zařízení vypnutá'); } catch (e) { engine.toast(e.message, 'warn'); } setBusy(false); ps.refresh(); }}>Vypnout na tomto zařízení</button>`}</div></div>`;
  return html`<div class="notify-state"><p>Zapni upozornění, ať ti upomínky a termíny přijdou do telefonu nebo počítače, i když je aplikace zavřená. Na server jde jen čas upozornění, ne jeho text.</p>
    <${NotifyButton} onDone=${ps.refresh} /></div>`;
}

// ---------- karta na obrazovce Dnes
const HIDE_KEY = 'zd-setup-hide';
export function PhoneSetupCard() {
  const st = useInstallState();
  const ps = usePushState();
  const [hidden, setHidden] = useState(() => { try { return Number(localStorage.getItem(HIDE_KEY) || 0) > Date.now(); } catch (e) { return false; } });
  const needInstall = !st.standalone && (st.pf !== 'desktop' || st.prompt);
  const needPush = ['off', 'ios-install'].includes(ps.status) && !ps.loading;
  if (hidden || (!needInstall && !needPush)) return null;
  const hide = () => { try { localStorage.setItem(HIDE_KEY, String(Date.now() + 7 * 86400000)); } catch (e) { /* */ } setHidden(true); };
  return html`<${Card} title="Nastav si telefon" icon="mobile" cls="setup-card" action=${html`<button class="btn sm ghost" onClick=${hide}>Teď ne</button>`}>
    <ol class="setup-steps">
      ${needInstall && html`<li><div class="grow"><b>Přidej si aplikaci na plochu</b><span class="muted small">Otevře se jako běžná aplikace a funguje i bez internetu.</span></div><${InstallButton} small /></li>`}
      ${needPush && html`<li><div class="grow"><b>Zapni upozornění</b><span class="muted small">${ps.status === 'ios-install' ? 'Na iPhonu až po přidání na plochu – pak aplikaci otevři z ikony.' : 'Upomínky a termíny přijdou, i když je aplikace zavřená.'}</span></div>
        ${ps.status === 'off' ? html`<${NotifyButton} onDone=${ps.refresh} label="Zapnout" />` : html`<span class="chip">nejdřív plocha</span>`}</li>`}
    </ol>
    <a class="small" href="#/nastaveni/upozorneni"><${Icon} n="gear" s=${14} /> Kdy a jaká upozornění chodí</a>
  </${Card}>`;
}

// ---------- stránka nastavení upozornění
export function NotifySettingsPage() {
  useData();
  const [cfg, setCfg] = useState(notifyCfg);
  const [dirty, setDirty] = useState(false);
  const upd = (patch) => { setCfg({ ...cfg, ...patch }); setDirty(true); };
  const bad = !cfg.from || !cfg.to || cfg.from >= cfg.to;
  const endBad = cfg.types.konec && cfg.endOfDay && (cfg.endOfDay < cfg.from || cfg.endOfDay > cfg.to);
  const save = async () => {
    if (bad || endBad) return;
    await store.saveSingle('settings', { notify: cfg });
    setDirty(false); engine.toast('Nastavení upozornění uloženo');
  };
  const now = Date.now();
  const plan = Object.values(buildPlan(cfg)).filter((at) => new Date(at).getTime() > now).sort();
  const saveBtn = html`<button class="btn primary" disabled=${!dirty || bad || endBad} onClick=${save}>Uložit</button>`;
  return html`<div class="page narrow-page">
    <${PageHead} title="Upozornění" sub="Kdy a jaká upozornění ti chodí do telefonu a počítače." backTo="/nastaveni" actions=${saveBtn} />
    <${Card} title="Na tomto zařízení" icon="bell"><${NotifyControl} /></${Card}>
    <${Card} title="Kdy smí chodit" icon="moon">
      <div class="row wrap gap-s">
        <label class="field"><span class="lbl">Od</span><input type="time" value=${cfg.from} onInput=${(e) => upd({ from: e.target.value })} /></label>
        <label class="field"><span class="lbl">Do</span><input type="time" value=${cfg.to} onInput=${(e) => upd({ to: e.target.value })} /></label>
      </div>
      ${bad && html`<p class="err">Čas „od“ musí být dřív než „do“.</p>`}
      <p class="muted small">Upozornění nastavené mimo tyto hodiny přijde na začátku dalšího povoleného času (např. ve 21:30 → ráno v ${cfg.from || '7:00'}).</p>
      <label class="check"><input type="checkbox" checked=${cfg.workdaysOnly} onChange=${(e) => upd({ workdaysOnly: e.target.checked })} />
        <span><b>Pracovní upozornění jen v pracovní dny</b><br /><span class="muted small">O víkendu a ve svátek se posunou na první pracovní den. Osobní chodí každý den.</span></span></label>
    </${Card}>
    <${Card} title="Co mi má chodit" icon="check">
      <p class="muted small">Ranní přehled chodí v ${cfg.from || '7:00'} (začátek povolených hodin), lhůty o půl hodiny později, onkoboard o hodinu a příprava pacientů o dvě hodiny později – jen ve všední dny.</p>
      ${NOTIFY_TYPES.map(([k, l, d]) => html`<label class="check"><input type="checkbox" checked=${cfg.types[k]} onChange=${(e) => upd({ types: { ...cfg.types, [k]: e.target.checked } })} />
        <span><b>${l}</b><br /><span class="muted small">${d}</span></span></label>`)}
      ${cfg.types.konec && html`<label class="field"><span class="lbl">Konec dne v</span><input type="time" value=${cfg.endOfDay || '15:00'} onInput=${(e) => upd({ endOfDay: e.target.value })} /></label>
        ${endBad && html`<p class="err">Čas konce dne musí být v povolených hodinách (${cfg.from}–${cfg.to}).</p>`}`}
      <label class="check"><input type="checkbox" checked=${cfg.silent} onChange=${(e) => upd({ silent: e.target.checked })} />
        <span><b>Tichá upozornění</b><br /><span class="muted small">Bez zvuku a vibrací (funguje hlavně na Androidu a v počítači).</span></span></label>
      <p class="muted small">Vypnutý druh se dál ukazuje v aplikaci (Dnes, Zápisník, Kalendář), jen nepřijde upozornění.</p>
    </${Card}>
    <${Card} title="Naplánováno" icon="clock">
      <p>${plan.length ? html`Čeká <b>${plan.length}</b> ${plural(plan.length, 'upozornění', 'upozornění', 'upozornění')}, nejbližší <b>${fmtWhen(plan[0])}</b>.` : 'Žádné upozornění teď nečeká.'}</p>
      <p class="muted small">Upozornění se nastavuje u zápisu v Zápisníku (Připomenout) a u termínu v Kalendáři (Upozornit).</p>
    </${Card}>
    <div class="row end">${saveBtn}</div>
  </div>`;
}

// ---------- nová verze
export function UpdateBanner() {
  if (!engine.state.updateReady) return null;
  return html`<div class="banner info"><${Icon} n="sync" s=${18} /> Je připravená nová verze aplikace.<span class="grow" />
    <button class="btn sm primary" onClick=${() => location.reload()}>Načíst novou verzi</button></div>`;
}
