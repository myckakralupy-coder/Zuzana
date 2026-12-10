// Kostra aplikace: směrování (#/…), navigace (boční panel / spodní lišta), stav, upozornění.
import { html, useState, useEffect, useData, Icon, Safe } from './h.js';
import * as engine from '../engine.js';
import { SetupScreen, LockScreen, RecoveryKeyView, ReloginBanner } from './auth.js';
import { DnesPage } from './dnes.js';
import { ZapisnikPage } from './zapisnik.js';
import { PriruckaHome, CategoryPage, StepPage, EntryPage, GlossaryPage, ContactsPage, FavoritesPage, SosSheet } from './prirucka.js';
import { AkademiePage, ModulePage, QuizPage, CardsPage } from './akademie.js';
import { AdresarPage } from './adresar.js';
import { SablonyPage } from './sablony.js';
import { ExcelPage } from './excel.js';
import { NastaveniPage, NumbersPage } from './nastaveni.js';
import { CalendarPage } from './kalendar.js';
import { PatientsPage, PatientPage } from './pacienti.js';
import { NotifySettingsPage, UpdateBanner } from './telefon.js';
import { PrinosPage } from './prinos.js';
import { LhutyPage } from './lhuty-ui.js';
import { OnkoboardPage } from './onkoboard.js';
import { PredavkaPage } from './predavka.js';
import { KonecDnePage } from './konecdne.js';
import { NavodPage } from './navod.js';
import { fmtWhen } from '../util.js';

function parseHash() {
  const h = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = h.split('?');
  const params = Object.fromEntries(new URLSearchParams(qs || ''));
  return { parts: path.split('/').filter(Boolean), params, path };
}
function useRoute() {
  const [r, setR] = useState(parseHash());
  useEffect(() => {
    // nová stránka začíná nahoře; jen změna parametrů (jiný týden, jiný den onkoboardu) pozici nechá
    let last = parseHash().path;
    const f = () => { const n = parseHash(); if (n.path !== last) { last = n.path; window.scrollTo(0, 0); } setR(n); };
    addEventListener('hashchange', f); return () => removeEventListener('hashchange', f);
  }, []);
  return r;
}

const NAV = [
  ['/', 'Dnes', 'sun'], ['/kalendar', 'Kalendář', 'cal'], ['/pacienti', 'Pacienti', 'user'], ['/zapisnik', 'Zápisník', 'note'],
  ['/lhuty', 'Lhůty', 'clock'], ['/onkoboard', 'Onkoboard', 'layers'],
  ['/prirucka', 'Příručka', 'book'], ['/prinos', 'Deník přínosu', 'star'], ['/akademie', 'Akademie', 'cap'], ['/adresar', 'Adresář', 'users'], ['/sablony', 'Šablony', 'chat'],
  ['/excel', 'Excel', 'table'], ['/predavka', 'Předávka', 'share'], ['/konec-dne', 'Konec dne', 'moon'],
  ['/nastaveni', 'Nastavení', 'gear'], ['/navod', 'Co aplikace umí', 'info'],
];
const MOBILE = ['/', '/kalendar', '/pacienti', '/zapisnik'];

function Page({ r }) {
  const [a, b, c] = r.parts;
  const p = r.params;
  switch (a) {
    case undefined: return html`<${DnesPage} />`;
    case 'zapisnik': return html`<${ZapisnikPage} key=${p.f || ''} params=${p} />`;
    case 'prinos': return html`<${PrinosPage} />`;
    case 'lhuty': return html`<${LhutyPage} />`;
    case 'onkoboard': return html`<${OnkoboardPage} key=${p.d || ''} params=${p} />`;
    case 'predavka': return html`<${PredavkaPage} />`;
    case 'konec-dne': return html`<${KonecDnePage} />`;
    case 'navod': return html`<${NavodPage} />`;
    case 'kalendar': return html`<${CalendarPage} key=${JSON.stringify(p)} params=${p} />`;
    case 'pacienti': return html`<${PatientsPage} params=${p} />`;
    case 'pacient': return html`<${PatientPage} key=${b} code=${decodeURIComponent(b || '')} />`;
    case 'prirucka':
      if (b === 'h') return html`<${EntryPage} key=${c} id=${c} />`;
      if (b === 'k') return html`<${CategoryPage} key=${c} id=${c} />`;
      if (b === 'c') return html`<${StepPage} key=${c} id=${c} />`;
      if (b === 'slovnik') return html`<${GlossaryPage} key=${p.q || ''} params=${p} />`;
      if (b === 'kontakty') return html`<${ContactsPage} />`;
      if (b === 'oblibene') return html`<${FavoritesPage} />`;
      return html`<${PriruckaHome} params=${p} />`;
    case 'akademie':
      if (b === 'm') return html`<${ModulePage} key=${c} id=${c} />`;
      if (b === 'test') return html`<${QuizPage} key=${c} id=${c} />`;
      if (b === 'karticky') return html`<${CardsPage} key=${c} deck=${c} />`;
      return html`<${AkademiePage} />`;
    case 'adresar': return html`<${AdresarPage} />`;
    case 'sablony': return html`<${SablonyPage} />`;
    case 'excel': return html`<${ExcelPage} />`;
    case 'nastaveni':
      if (b === 'cisla') return html`<${NumbersPage} params=${p} />`;
      if (b === 'upozorneni') return html`<${NotifySettingsPage} />`;
      return html`<${NastaveniPage} />`;
    case 'vice': return html`<${MorePage} />`;
    default: return html`<div class="page"><h1>Stránka nenalezena</h1><a href="#/">Zpět na Dnes</a></div>`;
  }
}

function MorePage() {
  return html`<div class="page"><h1>Další</h1>
    <a class="card guide-link" href="#/navod"><${Icon} n="info" s=${22} /><div class="grow"><b>Co aplikace umí</b><div class="muted small">Průvodce všemi funkcemi a první kroky</div></div><${Icon} n="right" s=${18} /></a>
    <div class="more-grid">
    ${NAV.filter(([p]) => !MOBILE.includes(p) && p !== '/navod').map(([p, t, i]) => html`<a class="more" href=${'#' + p}><${Icon} n=${i} s=${26} /><b>${t}</b></a>`)}
    <a class="more" href="#/prirucka/slovnik"><${Icon} n="file" s=${26} /><b>Slovník</b></a>
    <a class="more" href="#/prirucka/kontakty"><${Icon} n="phone" s=${26} /><b>Linky a organizace</b></a>
    <a class="more" href="#/nastaveni/upozorneni"><${Icon} n="bell" s=${26} /><b>Upozornění</b></a>
  </div></div>`;
}

function SyncDot() {
  const s = engine.state.sync;
  const map = { ok: ['cloud', 'ok', 'Synchronizováno'], syncing: ['sync', 'spin', 'Synchronizuji…'], offline: ['cloudoff', 'warn', 'Offline – uloženo v zařízení'],
    error: ['cloudoff', 'bad', 'Chyba synchronizace'], login: ['cloudoff', 'warn', 'Přihlas se znovu'], local: ['lock', 'muted', 'Jen v tomto zařízení'], idle: ['cloud', 'muted', 'Připraveno'] };
  const [ic, cls, t] = map[s.status] || map.idle;
  return html`<a class=${'sync ' + cls} href="#/nastaveni" title=${t + (s.lastAt ? ' · ' + fmtWhen(s.lastAt) : '')}><${Icon} n=${ic} s=${18} /><span>${t}</span></a>`;
}

function SafeModeBanner() {
  return html`<div class="safe-banner" role="status"><${Icon} n="info" s=${18} />
    <span>Bezpečný režim: minulé spuštění se nedokončilo, a tak jsou automatické lhůty a upozornění chvíli vypnuté. Data jsou v pořádku.</span>
    <button class="btn small" onClick=${() => engine.leaveSafeMode()}>Spustit normálně</button></div>`;
}

function Shell() {
  const r = useRoute();
  const [sos, setSos] = useState(false);
  const cur = '/' + (r.parts[0] || '');
  useEffect(() => { document.title = 'Zuzčin den'; }, []);
  const isOn = (p) => (p === '/' ? cur === '/' : cur === p || (p === '/pacienti' && cur === '/pacient'));
  return html`<div class="shell">
    <aside class="side">
      <a class="brand" href="#/"><span class="logo">Z</span><div><b>Zuzčin den</b><span>koordinace onko péče</span></div></a>
      <nav>${NAV.map(([p, t, i]) => html`<a class=${isOn(p) ? 'on' : ''} href=${'#' + p}><${Icon} n=${i} /><span>${t}</span></a>`)}</nav>
      <button class="sos-btn wide" onClick=${() => setSos(true)}><${Icon} n="sos" /> Krize</button>
      <div class="side-foot"><${SyncDot} /><button class="link small" onClick=${() => engine.lock()}><${Icon} n="lock" s=${14} /> Zamknout</button></div>
    </aside>
    <div class="main">
      <header class="topbar">
        <a class="brand" href="#/"><span class="logo">Z</span><b>Zuzčin den</b></a><span class="grow" />
        <${SyncDot} />
        <a class="icon-btn" href="#/prirucka" aria-label="Hledat v příručce"><${Icon} n="search" /></a>
        <button class="sos-btn small" onClick=${() => setSos(true)} aria-label="Krize"><${Icon} n="sos" s=${18} /></button>
      </header>
      ${engine.state.needsLogin && engine.hasServer && html`<${ReloginBanner} />`}
      <${UpdateBanner} />
      ${engine.safeMode() && html`<${SafeModeBanner} />`}
      <main id="obsah"><${Safe} key=${r.path} label="Tahle stránka"><${Page} r=${r} /><//></main>
    </div>
    <nav class="tabbar">${[...NAV.filter(([p]) => MOBILE.includes(p)), ['/vice', 'Další', 'menu']].map(([p, t, i]) => html`
      <a class=${isOn(p) || (p === '/vice' && !MOBILE.includes(cur) && cur !== '/' && cur !== '/pacient') ? 'on' : ''} href=${'#' + p}><${Icon} n=${i} /><span>${t}</span></a>`)}</nav>
    ${sos && html`<${SosSheet} onClose=${() => setSos(false)} />`}
  </div>`;
}

function Toast() {
  const t = engine.state.toast;
  if (!t) return null;
  return html`<div class=${'toast ' + (t.kind || '')} role="status">${t.kind === 'remind' && html`<${Icon} n="bell" s=${18} />`}${t.text}</div>`;
}

export function App() {
  const st = useData();
  if (st.pendingRecovery) return html`<div class="auth"><${RecoveryKeyView} text=${st.pendingRecovery} onDone=${() => engine.ackRecovery()} /></div>`;
  let body;
  if (st.phase === 'loading') body = html`<div class="loading full">Načítám…</div>`;
  else if (st.phase === 'setup') body = html`<${SetupScreen} />`;
  else if (st.phase === 'locked') body = html`<${LockScreen} />`;
  else body = html`<${Shell} />`;
  return html`<${Safe} label="Aplikace">${body}<//><${Toast} />`;
}
