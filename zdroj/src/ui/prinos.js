// Deník přínosu: co jsi komu ulehčila. Z drobností se skládá měsíční shrnutí pro lékaře a vedení.
// Položka: {type:'win', at, cat, text, minutes, patient, thanks}. Jména pacientů sem nepatří, jen kódy.
import { html, useState, useData, Icon, Modal, Field, PageHead, Card, Empty, Segmented } from './h.js';
import * as store from '../store.js';
import { toast } from '../engine.js';
import { profile } from './sablony.js';
import { collabPeople, stageAt } from './adresar.js';
import { kpiByMonth } from '../lhuty.js';
import { fmtDate, fmtShortDate, toDateInput, fromInputs, normCode, PATIENT_RE, copyText, plural } from '../util.js';

export const WIN_CATS = [
  ['admin', 'Převzala jsem práci', 'check'],
  ['podklady', 'Podklady na MDT včas', 'table'],
  ['zachyceno', 'Zachytila jsem problém', 'alert'],
  ['zrychleni', 'Urychlila jsem cestu', 'clock'],
  ['pacient', 'Pomoc pacientovi a rodině', 'heart'],
  ['dik', 'Poděkování / pochvala', 'star'],
];
const CAT = Object.fromEntries(WIN_CATS.map(([k, l, i]) => [k, { l, i }]));
const MINUTES = [['', '—'], ['5', '5 min'], ['10', '10 min'], ['15', '15 min'], ['30', '30 min'], ['60', '1 h'], ['120', '2 h']];
const MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
const PLACEHOLDER = {
  admin: 'Např. objednala jsem CT a MR pro 3 pacienty dr. Nováka',
  podklady: 'Např. podklady k MA-012 kompletní den před MDT',
  zachyceno: 'Např. chyběla histologie k PR-004, zjistila jsem termín a dala vědět lékaři',
  zrychleni: 'Např. sehnala jsem dřívější termín MR, PA-002 stihne onkoboard o týden dřív',
  pacient: 'Např. vysvětlila jsem přípravu na kolonoskopii, pacient nevolal na ambulanci',
  dik: 'Např. dr. Nováková poděkovala za připravené podklady',
};
const monthKey = (d) => `${d.getFullYear()}-${d.getMonth()}`;
const hours = (min) => (min >= 60 ? `${Math.round((min / 60) * 10) / 10} h`.replace('.', ',') : `${min} min`);

export function winsInMonth(d) {
  const k = monthKey(d);
  return store.all('win').filter((w) => monthKey(new Date(w.at)) === k).sort((a, b) => String(b.at ?? '').localeCompare(String(a.at ?? '')));
}
export function monthStats(d) {
  const list = winsInMonth(d);
  const by = Object.fromEntries(WIN_CATS.map(([k]) => [k, 0]));
  let minutes = 0;
  for (const w of list) { by[w.cat] = (by[w.cat] || 0) + 1; minutes += Number(w.minutes) || 0; }
  return { list, by, minutes };
}
function excelKpi(d) {
  const snap = store.single('excel');
  if (!snap) return null;
  const open = (snap.patients || []).filter((p) => p.open && !['Uzavřený', 'Pozastavený'].includes(p.stav));
  const k = monthKey(d);
  const mdt = (snap.patients || []).filter((p) => p.mdt && monthKey(new Date(p.mdt)) === k);
  return { open: open.length, mdt: mdt.length, complete: mdt.filter((p) => p.podklady === 'Ano').length, at: snap.importedAt };
}

/** Kolik lidí spolupracuje na konci měsíce (nebo dnes) a na jeho začátku – jen pro Zuzku, ne do e-mailu. */
function collabKpi(month) {
  const people = collabPeople();
  if (!people.length) return null;
  const start = new Date(month.getFullYear(), month.getMonth(), 1);
  const end = new Date(Math.min(Date.now(), new Date(month.getFullYear(), month.getMonth() + 1, 1).getTime() - 1));
  const w = (d) => people.filter((c) => ['spolupracujeme', 'spojenec'].includes(stageAt(c, d))).length;
  return { now: w(end), start: w(start) };
}

/** Text měsíčního shrnutí (do e-mailu garantům a primáři). */
export function buildSummary(d) {
  const { list, by, minutes } = monthStats(d);
  const kpi = excelKpi(d);
  const p = profile();
  const L = [`Koordinace onkologických pacientů – ${MONTHS[d.getMonth()]} ${d.getFullYear()}`, ''];
  if (kpi) {
    L.push(`• Pacienti v koordinaci: ${kpi.open} (podle Excelu k ${fmtDate(new Date(kpi.at))})`);
    if (kpi.mdt) L.push(`• Na onkoboard v tomto měsíci: ${kpi.mdt}, z toho s kompletními podklady ${kpi.complete}`);
  }
  const km = kpiByMonth(2, new Date(d.getFullYear(), d.getMonth(), 15));
  const cur = km[1], prev = km[0];
  if (cur && cur.count && cur.median != null) {
    L.push(`• Od dne 0 do onkoboardu: medián ${cur.median} dní, v limitu ${cur.inLimit} z ${cur.count}` + (prev && prev.median != null ? ` (minulý měsíc ${prev.median} dní)` : ''));
  }
  const parts = [['admin', 'převzatá práce'], ['podklady', 'podklady na MDT včas'], ['zachyceno', 'zachycené problémy'], ['zrychleni', 'urychlená cesta pacienta'], ['pacient', 'pomoc pacientům a rodinám']]
    .filter(([k]) => by[k]).map(([k, l]) => `${l} ${by[k]}×`);
  if (parts.length) { const t = parts.join(' · '); L.push('• ' + t.charAt(0).toUpperCase() + t.slice(1)); }
  if (minutes) L.push(`• Odhad ušetřeného času lékařů a sester: ${hours(minutes)}`);
  const ex = [...list.filter((w) => ['zachyceno', 'zrychleni'].includes(w.cat)), ...list.filter((w) => ['podklady', 'admin', 'pacient'].includes(w.cat))].slice(0, 3);
  if (ex.length) { L.push('', 'Příklady:'); ex.forEach((w) => L.push('– ' + w.text)); }
  L.push('', 'Děkuji všem za spolupráci a rychlé reakce na dotazy.', 'Příští měsíc chci zlepšit: …', '', `${p.jmeno}`, `${p.role}, linka ${p.linka}`);
  return L.join('\n');
}

export function WinEditor({ win = null, preset = {}, onClose }) {
  const isNew = !win || !win.id;
  const init = win || preset || {};
  const [cat, setCat] = useState(init.cat || 'admin');
  const [text, setText] = useState(init.text || '');
  const [minutes, setMinutes] = useState(init.minutes ? String(init.minutes) : '');
  const [patient, setPatient] = useState(init.patient || '');
  const [date, setDate] = useState(toDateInput(init.at ? new Date(init.at) : new Date()));
  const code = normCode(patient).replace(/^([A-Z]{2})-?(\d{3})$/, '$1-$2');
  const codeErr = patient && !PATIENT_RE.test(code) ? 'Jen kód pacienta (MA-012), ne jméno.' : '';
  const save = async () => {
    if (codeErr) return;
    if (!text.trim()) { toast('Napiš jednou větou, co se povedlo', 'warn'); return; }
    const now = new Date();
    const at = date === toDateInput(now) ? now : fromInputs(date, '12:00');
    await store.save({ ...(win && win.id ? win : {}), type: 'win', cat, text: text.trim(), minutes: minutes ? Number(minutes) : null, patient: PATIENT_RE.test(code) ? code : '', at: (win && win.id && date === toDateInput(new Date(win.at))) ? win.at : at.toISOString() });
    toast(isNew ? 'Zapsáno do deníku přínosu ✓' : 'Uloženo'); onClose();
  };
  const del = async () => { if (window.confirm('Smazat záznam?')) { await store.remove(win.id); onClose(); } };
  return html`<${Modal} title=${isNew ? 'Co se povedlo' : 'Upravit záznam'} onClose=${onClose}
    footer=${html`${!isNew && html`<button type="button" class="btn ghost danger" onClick=${del}><${Icon} n="trash" s=${16} /> Smazat</button>`}<span class="grow" />
      <button type="button" class="btn ghost" onClick=${onClose}>Zrušit</button><button type="button" class="btn primary" onClick=${save}>Uložit</button>`}>
    <div class="win-cats">${WIN_CATS.map(([k, l, i]) => html`<button type="button" class=${'win-cat c-' + k + (cat === k ? ' on' : '')} aria-pressed=${cat === k} onClick=${() => setCat(k)}><${Icon} n=${i} s=${16} /> ${l}</button>`)}</div>
    <${Field} label="Co a komu" hint="Jedna věta. Pacienti jen kódem, jména lékařů klidně."><textarea rows="2" value=${text} onInput=${(e) => setText(e.target.value)} placeholder=${PLACEHOLDER[cat]} autofocus /></${Field}>
    <div class="row wrap gap-s">
      <label class="field"><span class="lbl">Ušetřený čas lékaře/sestry</span><select value=${minutes} onChange=${(e) => setMinutes(e.target.value)}>${MINUTES.map(([v, l]) => html`<option value=${v}>${l}</option>`)}</select></label>
      <label class="field"><span class="lbl">Pacient (nepovinné)</span><input value=${patient} onInput=${(e) => setPatient(e.target.value)} placeholder="MA-012" autocapitalize="characters" /></label>
      <label class="field"><span class="lbl">Den</span><input type="date" value=${date} onInput=${(e) => setDate(e.target.value)} /></label>
    </div>
    ${codeErr && html`<p class="err">${codeErr}</p>`}
  </${Modal}>`;
}

/** Karta na obrazovku Dnes. */
export function WinCard() {
  const [edit, setEdit] = useState(false);
  const { list, minutes } = monthStats(new Date());
  return html`<${Card} title="Deník přínosu" icon="star" action=${html`<a class="btn sm ghost" href="#/prinos">Celý deník</a>`}>
    <p class="small">${list.length ? html`Tento měsíc <b>${list.length}</b> ${plural(list.length, 'záznam', 'záznamy', 'záznamů')}${minutes ? html`, lékařům a sestrám ušetřeno asi <b>${hours(minutes)}</b>` : ''}.` : 'Zapisuj si, co jsi komu ulehčila. Z toho složíš měsíční shrnutí pro lékaře.'}</p>
    <button class="btn sm" onClick=${() => setEdit(true)}><${Icon} n="plus" s=${16} /> Co se dnes povedlo</button>
    ${edit && html`<${WinEditor} onClose=${() => setEdit(false)} />`}
  </${Card}>`;
}

export function PrinosPage() {
  useData();
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [edit, setEdit] = useState(null);
  const [showText, setShowText] = useState(false);
  const { list, by, minutes } = monthStats(month);
  const kpi = excelKpi(month);
  const ck = collabKpi(month);
  const move = (n) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const summary = buildSummary(month);
  const copy = async () => { await copyText(summary); toast('Shrnutí zkopírované – vlož ho do e-mailu'); };
  const mail = 'mailto:?subject=' + encodeURIComponent(summary.split('\n')[0]) + '&body=' + encodeURIComponent(summary);
  const thanks = list.filter((w) => w.cat === 'dik');
  return html`<div class="page">
    <${PageHead} title="Deník přínosu" sub="Co jsi komu ulehčila. Z drobností se skládá měsíční shrnutí pro lékaře a vedení."
      actions=${html`<button class="btn primary" onClick=${() => setEdit({})}><${Icon} n="plus" /> Co se povedlo</button>`} />
    <div class="row gap-s mb cal-nav">
      <button class="icon-btn" onClick=${() => move(-1)} aria-label="Předchozí měsíc"><${Icon} n="left" /></button>
      <h2 class="cal-title">${MONTHS[month.getMonth()].replace(/^./, (c) => c.toUpperCase())} ${month.getFullYear()}</h2>
      <button class="icon-btn" onClick=${() => move(1)} aria-label="Další měsíc"><${Icon} n="right" /></button>
    </div>
    <div class="dash">
      <div class="col">
        <${Card} title="Souhrn měsíce" icon="layers">
          <div class="win-stats">
            <div><b>${list.length}</b><span>${plural(list.length, 'záznam', 'záznamy', 'záznamů')}</span></div>
            <div><b>${minutes ? hours(minutes) : '–'}</b><span>ušetřeno lékařům a sestrám</span></div>
            ${kpi && html`<div><b>${kpi.open}</b><span>pacientů v koordinaci</span></div>`}
            ${kpi && kpi.mdt > 0 && html`<div><b>${kpi.complete}/${kpi.mdt}</b><span>na MDT s kompletními podklady</span></div>`}
            ${ck && html`<a class="win-stat-link" href="#/adresar"><b>${ck.now}</b><span>${ck.now === 1 ? 'člověk spolupracuje' : ck.now >= 2 && ck.now <= 4 ? 'lidé spolupracují' : 'lidí spolupracuje'}${ck.now !== ck.start ? ` (začátek měsíce ${ck.start})` : ''}</span></a>`}
          </div>
          <div class="row wrap gap-s mt-s">${WIN_CATS.filter(([k]) => by[k]).map(([k, l, i]) => html`<span class=${'chip win-chip c-' + k}><${Icon} n=${i} s=${12} /> ${l}: ${by[k]}</span>`)}</div>
          ${kpi && html`<p class="muted small mt-s">Čísla pacientů jsou podle posledního načteného Excelu (${fmtDate(new Date(kpi.at))}).</p>`}
        </${Card}>
        <${Card} title="Shrnutí pro lékaře a vedení" icon="mail">
          <p class="small">Krátký e-mail garantům a primáři jednou za měsíc. Zkontroluj ho a doplň, co chceš příště zlepšit.</p>
          <div class="row wrap gap-s"><button class="btn primary" onClick=${copy}><${Icon} n="copy" s=${16} /> Zkopírovat shrnutí</button>
            <a class="btn" href=${mail}><${Icon} n="mail" s=${16} /> Otevřít v e-mailu</a>
            <button class="btn ghost" onClick=${() => setShowText(!showText)}>${showText ? 'Skrýt text' : 'Ukázat text'}</button></div>
          ${showText && html`<pre class="win-summary">${summary}</pre>`}
          <p class="muted small mt-s">Tip: v shrnutí poděkuj konkrétním lékařům a sestrám. Viz <a href="#/prirucka/h/ukazat-prinos">Jak ukázat přínos</a>.</p>
        </${Card}>
        <${TrendCard} />
        ${thanks.length > 0 && html`<${Card} title="Poděkování" icon="heart">${thanks.map((w) => html`<p class="small">„${w.text}“ <span class="muted">${fmtShortDate(new Date(w.at))}</span></p>`)}</${Card}>`}
      </div>
      <div class="col">
        <${Card} title="Záznamy" icon="note">
          ${list.length ? html`<div class="win-list">${list.map((w) => html`<div class=${'win-row c-' + w.cat} role="button" tabIndex="0" onClick=${() => setEdit(w)} onKeyDown=${(e) => e.key === 'Enter' && setEdit(w)}>
              <span class="win-ico"><${Icon} n=${(CAT[w.cat] || CAT.admin).i} s=${16} /></span>
              <div class="grow min0"><div>${w.text}</div><div class="muted small">${fmtShortDate(new Date(w.at))} · ${(CAT[w.cat] || CAT.admin).l}${w.minutes ? ' · ' + hours(w.minutes) : ''}${w.patient ? ' · ' + w.patient : ''}</div></div>
            </div>`)}</div>`
            : html`<${Empty} icon="star" title="Zatím nic">Zapiš si první věc, kterou jsi komu ulehčila. Stačí jedna věta.</${Empty}>`}
        </${Card}>
        <p class="muted small"><a href="#/prirucka/h/prace-navic">Lékaři mě berou jako práci navíc – co s tím</a></p>
      </div>
    </div>
    ${edit && html`<${WinEditor} win=${edit.id ? edit : null} onClose=${() => setEdit(null)} />`}
  </div>`;
}

const MSHORT = ['led', 'úno', 'bře', 'dub', 'kvě', 'čvn', 'čvc', 'srp', 'zář', 'říj', 'lis', 'pro'];
/** Vývoj po měsících (podle data onkoboardu v posledním Excelu). */
function TrendCard() {
  const k = kpiByMonth(6);
  if (!k.length || !k.some((m) => m.count)) return html`<${Card} title="Vývoj čísel" icon="layers"><p class="muted small">Až v Excelu budou pacienti s datem onkoboardu, uvidíš tady, jak se zkracuje cesta od dne 0 k onkoboardu.</p></${Card}>`;
  const maxD = Math.max(35, ...k.map((m) => m.median || 0));
  return html`<${Card} title="Vývoj čísel" icon="layers">
    <p class="muted small">Dny od dne 0 do onkoboardu (medián) po měsících. Čárkovaná čára = 28 dní (u pankreatu je limit 21).</p>
    <div class="trend">${k.map((m) => html`<div class="trend-col" title=${m.count ? `${m.count} pacientů, medián ${m.median} dní, v limitu ${m.inLimit}` : 'bez onkoboardu'}>
      <span class="trend-val">${m.median != null ? m.median : '–'}</span>
      <div class="trend-bar-wrap"><div class=${'trend-bar' + (m.median != null && m.median > 28 ? ' over' : '')} style=${'height:' + (m.median != null ? Math.max(4, (m.median / maxD) * 100) : 0) + '%'} />
        <div class="trend-limit" style=${'bottom:' + (28 / maxD) * 100 + '%'} /></div>
      <span class="trend-lbl">${MSHORT[m.month.getMonth()]}</span><span class="trend-n">${m.count ? m.inLimit + '/' + m.count : ''}</span></div>`)}</div>
    <p class="muted small">Pod sloupcem: kolik pacientů mělo závěr onkoboardu v limitu. Počítá se z posledního načteného Excelu.</p>
  </${Card}>`;
}
