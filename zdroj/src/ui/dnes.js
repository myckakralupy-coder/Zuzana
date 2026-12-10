// Obrazovka Dnes: rychlý zápis, upomínky, přehled z Excelu, krize, otázka dne.
import { html, useState, useData, Icon, Card, Empty, nav, Safe } from './h.js';
import * as engine from '../engine.js';
import { CalRow, EventEditor } from './kalendar.js';
import { PhoneSetupCard } from './telefon.js';
import { collectItems, semCls } from '../agenda.js';
import { WinCard } from './prinos.js';
import { LhutyCard } from './lhuty-ui.js';
import { NewsBanner } from './navod.js';
import { KonecDneCard } from './konecdne.js';
import { pendingEvents } from './excel.js';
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

/** Dnešní termíny pacientů a osobní termíny (úkoly jsou v kartě Upomínky). */
function TodayCalendar() {
  const [ev, setEv] = useState(null);
  const t0 = startOfDay(), t1 = addDays(t0, 1), t2 = addDays(t0, 2);
  const only = { types: { terminy: true, ukoly: false, osobni: true } };
  const today = collectItems(t0, t1, only), tomorrow = collectItems(t1, t2, only);
  const open = (it) => (it.source === 'event' ? setEv({ event: it.ref }) : nav('/pacient/' + it.code));
  return html`<${Card} title="Dnes v kalendáři" icon="cal" action=${html`<a class="btn sm ghost" href="#/kalendar">Kalendář</a>`}>
    ${today.length ? html`<div class="cal-list">${today.map((it) => html`<${CalRow} key=${it.key} it=${it} onOpen=${open} />`)}</div>`
      : html`<p class="muted small">Dnes žádné termíny.</p>`}
    ${tomorrow.length > 0 && html`<p class="muted small mt-s">Zítra: ${tomorrow.slice(0, 4).map((it) => (it.allDay ? '' : `${it.at.getHours()}:${String(it.at.getMinutes()).padStart(2, '0')} `) + (it.code ? it.code + ' ' : '') + it.title).join(' · ')}${tomorrow.length > 4 ? ` a další ${tomorrow.length - 4}` : ''}</p>`}
    <button class="btn sm ghost mt-s" onClick=${() => setEv({ preset: {} })}><${Icon} n="plus" s=${16} /> Termín</button>
    ${ev && html`<${EventEditor} event=${ev.event || null} preset=${ev.preset || {}} onClose=${() => setEv(null)} />`}
  </${Card}>`;
}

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
  const pendEv = pendingEvents().length;
  const s = store.single('settings') || {};
  return html`<div class="page dnes">
    <div class="hello">
      <div><h1>${greeting()}, ${s.vocative || 'Zuzko'}</h1><p class="sub">${fmtLongDay(new Date())}</p></div>
      <button class="sos-btn" onClick=${() => setSos(true)}><${Icon} n="sos" /> Krize</button>
    </div>
    <form class="search-box mb" onSubmit=${(e) => { e.preventDefault(); nav('/prirucka?q=' + encodeURIComponent(q)); }}>
      <${Icon} n="search" /><input type="search" value=${q} onInput=${(e) => setQ(e.target.value)} placeholder="Co se děje? Hledej v příručce…" aria-label="Hledat v příručce" />
    </form>
    <${Safe} label="Lišta s novinkami"><${NewsBanner} /><//>
    <${PhoneSetupCard} />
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
          <p class="muted small">${pendingLogs || pendEv ? html`Čeká na přenos do Excelu: ${[pendingLogs ? pendingLogs + ' kontaktů' : '', pendEv ? pendEv + ' termínů vyšetření' : ''].filter(Boolean).join(' a ')}. <a href="#/excel">Přenést</a>` : 'Všechny zapsané kontakty a termíny jsou v Excelu.'}</p>
        </${Card}>
        <${WinCard} />
        ${!engine.safeMode() && html`<${Safe} label="Karta Konec dne"><${KonecDneCard} /><//>`}
      </div>
      <div class="col">
        <${TodayCalendar} />
        ${!engine.safeMode() && html`<${Safe} label="Karta Lhůty"><${LhutyCard} /><//>`}
        <${Card} title="Z Excelu" icon="table" action=${html`<a class="btn sm ghost" href="#/excel">${snap ? 'Načíst znovu' : 'Načíst Excel'}</a>`}>
          ${!snap ? html`<${Empty} icon="table" title="Přehled zatím není">Načti Excel koordinace. Do aplikace se přenesou jen kódy pacientů a stav koordinace.</${Empty}>`
          : html`<p class="muted small">Načteno ${fmtWhen(snap.importedAt)} · otevřených ${ex.open}</p>
            ${ex.list.length ? html`<div class="pt-list">${ex.list.slice(0, 12).map((p) => html`<div class="pt clickable" role="button" tabIndex="0" onClick=${() => nav('/pacient/' + p.code)}>
              <a class="code" href=${'#/pacient/' + p.code}>${p.code}</a>${p.ft && html`<span class="chip red">FT</span>`}${p.semafor && html`<span class=${'sem ' + semCls(p.semafor)} title=${p.semafor} />`}
              <div class="grow"><div>${p.dalsi || p.faze}</div>${p.upoz && html`<div class="muted small">${p.upoz}</div>`}</div>
              <span class="small">${p.termin ? fmtWhen(p.termin, false) : html`<span class="red">bez termínu</span>`}</span></div>`)}</div>`
              : html`<p>Nic naléhavého. 👍</p>`}
            ${ex.mdt.length > 0 && html`<h4>Onkoboard tento týden</h4><div class="row wrap gap-s">${ex.mdt.map((p) => html`<a class="chip link" href=${'#/pacient/' + p.code}>${p.code} · ${fmtWhen(p.mdt, false)}${p.podklady === 'Ano' ? ' ✓' : ''}</a>`)}</div>`}
            ${ex.exams.length > 0 && html`<h4>Vyšetření dnes a zítra</h4><div class="pt-list">${ex.exams.map((x) => html`<div class="pt"><a class="code" href=${'#/pacient/' + x.code}>${x.code}</a><div class="grow">${x.typ}${x.prac && html`<span class="muted small"> · ${x.prac}</span>`}</div><span class="small">${fmtWhen(x.termin)}</span></div>`)}</div>`}`}
        </${Card}>
        <${QuestionOfDay} />
      </div>
    </div>
    ${edit && html`<${NoteEditor} note=${edit} onClose=${() => setEdit(null)} />`}
    ${log && html`<${LogEditor} onClose=${() => setLog(false)} />`}
    ${sos && html`<${SosSheet} onClose=${() => setSos(false)} />`}
  </div>`;
}
