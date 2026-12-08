// Obrazovka Dnes: rychlý zápis, upomínky, přehled z Excelu, krize, otázka dne.
import { html, useState, useData, Icon, Card, Empty, nav } from './h.js';
import * as store from '../store.js';
import { groupNotes, notes, NoteRow, NoteEditor, QuickAdd } from './zapisnik.js';
import { LogEditor } from './excel.js';
import { QuestionOfDay } from './akademie.js';
import { SosSheet } from './prirucka.js';
import { greeting, fmtLongDay, fmtWhen, startOfDay, addDays } from '../util.js';

function excelAttention(snap) {
  if (!snap) return { list: [], mdt: [], exams: [] };
  const today = startOfDay(), soon = addDays(today, 2), week = addDays(today, 8);
  const open = snap.patients.filter((p) => p.open && !['Uzavřený', 'Pozastavený'].includes(p.stav));
  const list = open.filter((p) => /ČERVEN|ORANŽ|CHYBÍ/i.test(p.semafor) || p.upoz || (p.termin && new Date(p.termin) < soon) || !p.termin)
    .sort((a, b) => (a.termin || '9').localeCompare(b.termin || '9'));
  const mdt = open.filter((p) => p.mdt && new Date(p.mdt) >= today && new Date(p.mdt) < week).sort((a, b) => a.mdt.localeCompare(b.mdt));
  const exams = snap.exams.filter((x) => x.termin && new Date(x.termin) >= today && new Date(x.termin) < soon).sort((a, b) => a.termin.localeCompare(b.termin));
  return { list, mdt, exams, open: open.length };
}
const semCls = (s) => (/ČERVEN/i.test(s) ? 'red' : /ORANŽ/i.test(s) ? 'orange' : /ZELEN/i.test(s) ? 'green' : '');

export function DnesPage() {
  useData();
  const [edit, setEdit] = useState(null);
  const [log, setLog] = useState(false);
  const [sos, setSos] = useState(false);
  const [q, setQ] = useState('');
  const g = groupNotes(notes());
  const due = [...g.overdue, ...g.today];
  const snap = store.single('excel');
  const ex = excelAttention(snap);
  const pendingLogs = store.all('log').filter((l) => !l.exportedAt).length;
  const s = store.single('settings') || {};
  return html`<div class="page dnes">
    <div class="hello">
      <div><h1>${greeting()}, ${s.vocative || 'Zuzko'}</h1><p class="sub">${fmtLongDay(new Date())}</p></div>
      <button class="sos-btn" onClick=${() => setSos(true)}><${Icon} n="sos" /> Krize</button>
    </div>
    <form class="search-box mb" onSubmit=${(e) => { e.preventDefault(); nav('/prirucka?q=' + encodeURIComponent(q)); }}>
      <${Icon} n="search" /><input type="search" value=${q} onInput=${(e) => setQ(e.target.value)} placeholder="Co se děje? Hledej v příručce…" aria-label="Hledat v příručce" />
    </form>
    <div class="dash">
      <div class="col">
        <${Card} title="Zapiš si" icon="note"><${QuickAdd} /></${Card}>
        <${Card} title="Upomínky" icon="bell" action=${html`<a class="btn sm ghost" href="#/zapisnik">Celý zápisník</a>`}>
          ${due.length ? html`${g.overdue.length > 0 && html`<h4 class="red">Po termínu</h4>`}
            ${g.overdue.map((n) => html`<${NoteRow} key=${n.id} n=${n} onEdit=${setEdit} />`)}
            ${g.today.length > 0 && html`<h4>Dnes</h4>`}${g.today.map((n) => html`<${NoteRow} key=${n.id} n=${n} onEdit=${setEdit} />`)}`
            : html`<${Empty} icon="check" title="Na dnešek nic nečeká">${g.tomorrow.length ? `Zítra: ${g.tomorrow.length}` : ''}</${Empty}>`}
          ${g.tomorrow.length > 0 && due.length > 0 && html`<p class="muted small">Zítra: ${g.tomorrow.length} ${g.tomorrow.length === 1 ? 'zápis' : 'zápisy'}</p>`}
        </${Card}>
        <${Card} title="Kontakty" icon="phone" action=${html`<button class="btn sm primary" onClick=${() => setLog(true)}><${Icon} n="plus" s=${16} /> Zapsat kontakt</button>`}>
          <p class="muted small">${pendingLogs ? html`${pendingLogs} kontaktů čeká na přenos do Excelu. <a href="#/excel">Přenést</a>` : 'Všechny zapsané kontakty jsou v Excelu.'}</p>
        </${Card}>
      </div>
      <div class="col">
        <${Card} title="Z Excelu" icon="table" action=${html`<a class="btn sm ghost" href="#/excel">${snap ? 'Načíst znovu' : 'Načíst Excel'}</a>`}>
          ${!snap ? html`<${Empty} icon="table" title="Přehled zatím není">Načti Excel koordinace. Do aplikace se přenesou jen kódy pacientů a stav koordinace.</${Empty}>`
          : html`<p class="muted small">Načteno ${fmtWhen(snap.importedAt)} · otevřených ${ex.open}</p>
            ${ex.list.length ? html`<div class="pt-list">${ex.list.slice(0, 12).map((p) => html`<div class="pt">
              <span class="code">${p.code}</span>${p.ft && html`<span class="chip red">FT</span>`}${p.semafor && html`<span class=${'sem ' + semCls(p.semafor)} title=${p.semafor} />`}
              <div class="grow"><div>${p.dalsi || p.faze}</div>${p.upoz && html`<div class="muted small">${p.upoz}</div>`}</div>
              <span class="small">${p.termin ? fmtWhen(p.termin, false) : html`<span class="red">bez termínu</span>`}</span></div>`)}</div>`
              : html`<p>Nic naléhavého. 👍</p>`}
            ${ex.mdt.length > 0 && html`<h4>Onkoboard tento týden</h4><div class="row wrap gap-s">${ex.mdt.map((p) => html`<span class="chip">${p.code} · ${fmtWhen(p.mdt, false)}${p.podklady === 'Ano' ? ' ✓' : ''}</span>`)}</div>`}
            ${ex.exams.length > 0 && html`<h4>Vyšetření dnes a zítra</h4><div class="pt-list">${ex.exams.map((x) => html`<div class="pt"><span class="code">${x.code}</span><div class="grow">${x.typ}${x.prac && html`<span class="muted small"> · ${x.prac}</span>`}</div><span class="small">${fmtWhen(x.termin)}</span></div>`)}</div>`}`}
        </${Card}>
        <${QuestionOfDay} />
      </div>
    </div>
    ${edit && html`<${NoteEditor} note=${edit} onClose=${() => setEdit(null)} />`}
    ${log && html`<${LogEditor} onClose=${() => setLog(false)} />`}
    ${sos && html`<${SosSheet} onClose=${() => setSos(false)} />`}
  </div>`;
}
