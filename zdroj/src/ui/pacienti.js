// Pacienti: seznam kódů a karta pacienta (stav z Excelu, termíny, poznámky, kontakty).
// Poznámky označené „vyskočí při otevření“ se ukážou hned po otevření karty. Jména se sem nepíšou – jen kódy.
import { html, useState, useData, Icon, Modal, Field, PageHead, Card, Empty, Segmented, nav } from './h.js';
import * as store from '../store.js';
import { toast } from '../engine.js';
import { patientIndex, patient as getPatient, collectItems, semCls, PROGRAMS } from '../agenda.js';
import { NoteRow, NoteEditor } from './zapisnik.js';
import { CalRow, EventEditor } from './kalendar.js';
import { LogEditor } from './excel.js';
import { PatientDeadlines } from './lhuty-ui.js';
import { PatientMdt } from './onkoboard.js';
import { fmtWhen, fmtDate, normCode, PATIENT_RE, startOfDay, addDays, plural } from '../util.js';

const fullCode = (s) => normCode(s).replace(/^([A-Z]{2})-?(\d{3})$/, '$1-$2');
const byNext = (a, b) => ((a.next ? a.next.getTime() : 9e15) - (b.next ? b.next.getTime() : 9e15)) || a.code.localeCompare(b.code);

// ---------- seznam
function PatientRow({ p }) {
  const x = p.excel;
  const firstNote = p.notes.find((n) => !n.done);
  const line = x ? (x.dalsi || x.faze) : (firstNote ? firstNote.title : '');
  return html`<a class=${'pt-card' + (p.closed ? ' closed' : '')} href=${'#/pacient/' + p.code}>
    <span class=${'sem ' + semCls(x && x.semafor)} title=${(x && x.semafor) || 'bez semaforu'} />
    <div class="grow min0">
      <div class="row gap-s wrap"><b class="code">${p.code}</b>${x && x.ft && html`<span class="chip red">FT</span>`}
        ${p.popup > 0 && html`<span class="chip warn" title="Má poznámku, která vyskočí při otevření"><${Icon} n="flag" s=${12} /> ${p.popup}</span>`}
        ${p.openTasks > 0 && html`<span class="chip" title="Otevřené poznámky a úkoly"><${Icon} n="note" s=${12} /> ${p.openTasks}</span>`}
        ${p.closed && html`<span class="chip">ukončen</span>`}</div>
      ${line && html`<div class="pt-line">${line}</div>`}
      ${x && x.faze && line !== x.faze && html`<div class="muted small">${x.faze}</div>`}
    </div>
    <div class="pt-next">${p.next ? html`<${Icon} n="cal" s=${14} /> ${fmtWhen(p.next.toISOString())}` : html`<span class="muted">bez termínu</span>`}</div>
  </a>`;
}

function AddPatient({ onClose }) {
  const [v, setV] = useState('');
  const code = fullCode(v);
  const ok = PATIENT_RE.test(code);
  const err = v && !ok ? 'Kód ve tvaru MA-012, PR-003 nebo PA-001. Jméno sem nepiš.' : '';
  const save = async () => {
    if (!ok) return;
    const ex = store.all('patient').find((r) => r.code === code);
    if (!ex) await store.save({ type: 'patient', code, archived: false });
    else if (ex.archived) await store.save({ ...ex, archived: false });
    onClose(); nav('/pacient/' + code);
  };
  return html`<${Modal} title="Přidat pacienta" onClose=${onClose}
    footer=${html`<span class="grow" /><button class="btn ghost" onClick=${onClose}>Zrušit</button><button class="btn primary" disabled=${!ok} onClick=${save}>Přidat</button>`}>
    <${Field} label="Kód pacienta" error=${err} hint="Stejný kód jako v Excelu. MA = mamologie, PR = proktologie, PA = pankreas.">
      <input value=${v} onInput=${(e) => setV(e.target.value)} onKeyDown=${(e) => e.key === 'Enter' && save()} placeholder="MA-012" autocapitalize="characters" autofocus /></${Field}>
  </${Modal}>`;
}

export function PatientsPage({ params }) {
  useData();
  const [q, setQ] = useState(params.q || '');
  const [show, setShow] = useState(params.f === 'vse' ? 'vse' : 'aktivni');
  const [add, setAdd] = useState(false);
  const all = [...patientIndex().values()];
  const qq = normCode(q).replace(/[^A-Z0-9]/g, '');
  const list = all.filter((p) => (show === 'vse' || !p.closed) && (!qq || p.code.replace('-', '').includes(qq)));
  const groups = ['MA', 'PR', 'PA'].map((k) => [k, list.filter((p) => p.code.startsWith(k)).sort(byNext)]).filter(([, l]) => l.length);
  const exact = fullCode(q);
  const go = (e) => { e.preventDefault(); if (PATIENT_RE.test(exact)) nav('/pacient/' + exact); };
  const activeN = all.filter((p) => !p.closed).length, closedN = all.length - activeN;
  return html`<div class="page">
    <${PageHead} title="Pacienti" sub="Jen kódy pacientů. Jména a diagnózy zůstávají v Excelu."
      actions=${html`<button class="btn primary" onClick=${() => setAdd(true)}><${Icon} n="plus" /> Přidat</button>`} />
    <div class="row wrap gap-s mb">
      <form class="search-box small grow pt-search" onSubmit=${go}><${Icon} n="search" s=${18} />
        <input type="search" value=${q} onInput=${(e) => setQ(e.target.value)} placeholder="Najít kód, např. MA-012" aria-label="Najít pacienta podle kódu" /></form>
      <${Segmented} small value=${show} onChange=${setShow} options=${[['aktivni', `V koordinaci ${activeN}`], ['vse', `Všichni ${all.length}`]]} />
    </div>
    ${!all.length ? html`<${Empty} icon="user" title="Zatím tu nejsou žádní pacienti">Načti Excel koordinace (Další → Excel) nebo přidej kód tlačítkem Přidat. Pacient se tu objeví i tehdy, když mu zapíšeš poznámku nebo termín.</${Empty}>`
      : !list.length ? html`<${Empty} icon="search" title="Nic nenalezeno">${PATIENT_RE.test(exact) ? html`<button class="btn sm primary mt-s" onClick=${() => nav('/pacient/' + exact)}>Otevřít ${exact}</button>` : 'Zkus jiný kód.'}</${Empty}>`
      : groups.map(([k, l]) => html`<section class="pt-group"><h2>${PROGRAMS[k]} <span class="count">${l.length}</span></h2>
          <div class="pt-cards">${l.map((p) => html`<${PatientRow} key=${p.code} p=${p} />`)}</div></section>`)}
    ${show === 'aktivni' && closedN > 0 && html`<p class="muted small mt">Ukončení a pozastavení pacienti (${closedN}) jsou pod „Všichni“.</p>`}
    ${add && html`<${AddPatient} onClose=${() => setAdd(false)} />`}
  </div>`;
}

// ---------- karta pacienta
function PopupNotes({ code, notes, onClose, onEdit }) {
  return html`<${Modal} title=${'Pozor u ' + code} onClose=${onClose}
    footer=${html`<span class="grow" /><button class="btn primary" onClick=${onClose} autofocus>Rozumím</button>`}>
    <div class="pop-list">${notes.map((n) => html`<div class="pop-note" key=${n.id}>
      <div class="row gap-s wrap"><span class="chip warn"><${Icon} n="flag" s=${12} /> ${n.kind || 'Poznámka'}</span>${n.remindAt && html`<span class="muted small"><${Icon} n="clock" s=${12} /> ${fmtWhen(n.remindAt)}</span>`}</div>
      <div class="pop-title">${n.title || (n.text || '').split('\n')[0]}</div>
      ${n.text && n.title && html`<div class="pop-text">${n.text}</div>`}
      <div class="row gap-s mt-s"><button class="btn sm ghost" onClick=${() => onEdit(n)}><${Icon} n="edit" s=${14} /> Upravit</button>
        <button class="btn sm ghost" onClick=${async () => { await store.save({ ...n, popup: false }); toast('Tahle poznámka už nevyskočí'); if (notes.length === 1) onClose(); }}>Už neukazovat</button></div>
    </div>`)}</div>
  </${Modal}>`;
}

function QuickPatientNote({ code }) {
  const [v, setV] = useState('');
  const [popup, setPopup] = useState(false);
  const add = async () => {
    const t = v.trim(); if (!t) return;
    const first = t.split('\n')[0].slice(0, 140);
    await store.save({ type: 'note', kind: 'Poznámka', title: first, text: first === t ? '' : t, patient: code, personal: false, remindAt: null, done: false, popup });
    setV(''); setPopup(false); toast(popup ? 'Uloženo – vyskočí při otevření karty' : 'Poznámka uložena');
  };
  return html`<div class="quick-note">
    <textarea rows="2" value=${v} onInput=${(e) => setV(e.target.value)} placeholder=${'Poznámka k ' + code + ' (bez jmen a diagnóz)'} aria-label=${'Poznámka k ' + code} />
    <div class="row wrap gap-s"><label class="check m0"><input type="checkbox" checked=${popup} onChange=${(e) => setPopup(e.target.checked)} /> Vyskočí při otevření karty</label>
      <span class="grow" /><button class="btn sm primary" onClick=${add} disabled=${!v.trim()}>Uložit poznámku</button></div>
  </div>`;
}

function ExcelCard({ x, exams, snap }) {
  const rows = [
    ['Fáze', x.faze], ['Semafor', x.semafor], ['Další krok', x.dalsi], ['Termín dalšího kroku', x.termin && fmtDate(new Date(x.termin))],
    ['Onkoboard', x.mdt && fmtDate(new Date(x.mdt)) + (x.podklady ? ` · podklady: ${x.podklady}` : '')], ['Stav vyšetření', x.staging],
    ['Dny od dne 0', x.dny != null ? String(x.dny) : ''], ['Den 0', x.den0 && fmtDate(new Date(x.den0))], ['Stav případu', x.stav],
  ].filter(([, v]) => v);
  return html`<${Card} title="Stav z Excelu" icon="table" action=${snap && html`<span class="muted small">načteno ${fmtWhen(snap.importedAt)}</span>`}>
    ${x.upoz && html`<div class="pt-warn"><${Icon} n="alert" s=${16} /> ${x.upoz}</div>`}
    ${x.ft && html`<p><span class="chip red">Fast-track</span></p>`}
    <dl class="kv">${rows.map(([k, v]) => html`<dt>${k}</dt><dd>${k === 'Semafor' ? html`<span class=${'sem inl ' + semCls(v)} />${v}` : v}</dd>`)}</dl>
    ${exams.length > 0 && html`<h4>Vyšetření v Excelu</h4><div class="pt-list">${exams.map((e) => html`<div class="pt"><div class="grow">${e.typ}<div class="muted small">${[e.stav, e.prac].filter(Boolean).join(' · ')}</div></div><span class="small">${e.termin ? fmtWhen(e.termin) : 'bez termínu'}</span></div>`)}</div>`}
  </${Card}>`;
}

export function PatientPage({ code: raw }) {
  useData();
  const code = fullCode(raw || '');
  const valid = PATIENT_RE.test(code);
  const p = valid ? getPatient(code) : null;
  const popNotes = p ? p.notes.filter((n) => n.popup && !n.done) : [];
  const [pop, setPop] = useState(() => popNotes.length > 0);
  const [editNote, setEditNote] = useState(null);
  const [editEv, setEditEv] = useState(null);
  const [log, setLog] = useState(null);
  const [showDone, setShowDone] = useState(false);
  const [showPast, setShowPast] = useState(false);
  if (!valid) return html`<div class="page"><${PageHead} title="Neplatný kód pacienta" backTo="/pacienti" /><p>Kód má tvar MA-012, PR-003 nebo PA-001.</p></div>`;

  const t0 = startOfDay();
  const only = { types: { terminy: true, ukoly: false, osobni: false }, code };
  const upcoming = collectItems(t0, addDays(t0, 400), only);
  const past = collectItems(addDays(t0, -365), t0, only).reverse();
  const openNotes = p.notes.filter((n) => !n.done).sort((a, b) => (Number(!!b.popup) - Number(!!a.popup)) || (a.remindAt || '9').localeCompare(b.remindAt || '9') || (b.createdAt || '').localeCompare(a.createdAt || ''));
  const doneNotes = p.notes.filter((n) => n.done).sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || ''));
  const logs = p.logs.slice().sort((a, b) => (b.at || '').localeCompare(a.at || ''));
  const x = p.excel;
  const known = !!(x || p.record || p.notes.length || p.events.length || p.logs.length);
  const openIt = (it) => { if (it.source === 'event') setEditEv({ event: it.ref }); else if (it.source === 'note') setEditNote({ note: it.ref }); else toast('Tenhle termín je z Excelu – změníš ho v Excelu a načteš znovu.'); };
  const toggleArchive = async () => {
    const r = p.record || { type: 'patient', code, archived: false };
    await store.save({ ...r, archived: !r.archived });
    toast(r.archived ? 'Pacient je zpět v koordinaci' : 'Pacient je ukončený – najdeš ho pod „Všichni“');
  };
  const status = x ? [x.stav && x.stav !== 'Otevřený' ? x.stav : 'v koordinaci', x.faze].filter(Boolean).join(' · ') : p.record ? 'přidán ručně' : '';
  return html`<div class="page patient">
    <${PageHead} title=${code} sub=${[p.program, status].filter(Boolean).join(' · ')} backTo="/pacienti"
      actions=${html`<a class="btn sm ghost" href=${'#/kalendar?v=seznam&p=' + code}><${Icon} n="cal" s=${16} /> V kalendáři</a>`} />
    <div class="row wrap gap-s mb pt-actions">
      <button class="btn primary" onClick=${() => setEditNote({ preset: { patient: code, kind: 'Poznámka' } })}><${Icon} n="note" s=${18} /> Poznámka</button>
      <button class="btn" onClick=${() => setEditNote({ preset: { patient: code, kind: 'Úkol' } })}><${Icon} n="check" s=${18} /> Úkol s upomínkou</button>
      <button class="btn" onClick=${() => setEditEv({ preset: { patient: code } })}><${Icon} n="cal" s=${18} /> Termín</button>
      <button class="btn" onClick=${() => setLog({ preset: { patient: code } })}><${Icon} n="phone" s=${18} /> Kontakt</button>
    </div>
    ${popNotes.length > 0 && !pop && html`<button class="pt-flagbar" onClick=${() => setPop(true)}><${Icon} n="flag" s=${16} />
      ${popNotes.length} ${plural(popNotes.length, 'důležitá poznámka', 'důležité poznámky', 'důležitých poznámek')} – ukázat</button>`}
    <div class="dash">
      <div class="col">
        <${Card} title="Poznámky a úkoly" icon="note">
          <${QuickPatientNote} code=${code} />
          ${openNotes.length ? html`<div class="mt">${openNotes.map((n) => html`<${NoteRow} key=${n.id} n=${n} onEdit=${(nn) => setEditNote({ note: nn })} hideCode />`)}</div>`
            : html`<p class="muted small mt">Zatím žádná otevřená poznámka ani úkol.</p>`}
          ${doneNotes.length > 0 && html`<button class="link small mt-s" onClick=${() => setShowDone(!showDone)}>${showDone ? 'Skrýt hotové' : `Hotové (${doneNotes.length})`}</button>
            ${showDone && html`<div class="mt-s">${doneNotes.slice(0, 50).map((n) => html`<${NoteRow} key=${n.id} n=${n} onEdit=${(nn) => setEditNote({ note: nn })} hideCode />`)}</div>`}`}
        </${Card}>
        <${Card} title="Kontakty" icon="phone" action=${html`<button class="btn sm ghost" onClick=${() => setLog({ preset: { patient: code } })}><${Icon} n="plus" s=${16} /> Zapsat</button>`}>
          ${logs.length ? html`<div class="pt-list">${logs.slice(0, 10).map((l) => html`<div class="pt clickable" onClick=${() => setLog({ log: l })} role="button" tabIndex="0">
            <span class="small pt-date">${fmtWhen(l.at)}</span><div class="grow"><div>${l.reason}</div><div class="muted small">${[l.channel, l.withWhom, l.result, l.note].filter(Boolean).join(' · ')}</div></div></div>`)}</div>`
            : html`<p class="muted small">Zatím žádný zapsaný kontakt.</p>`}
        </${Card}>
      </div>
      <div class="col">
        <${PatientDeadlines} code=${code} />
        <${PatientMdt} code=${code} />
        <${Card} title="Termíny" icon="cal" action=${html`<button class="btn sm ghost" onClick=${() => setEditEv({ preset: { patient: code } })}><${Icon} n="plus" s=${16} /> Termín</button>`}>
          ${upcoming.length ? html`<div class="cal-list">${upcoming.map((it) => html`<${CalRow} key=${it.key} it=${it} onOpen=${openIt} showDate hideCode />`)}</div>`
            : html`<p class="muted small">Žádné nadcházející termíny.</p>`}
          ${past.length > 0 && html`<button class="link small mt-s" onClick=${() => setShowPast(!showPast)}>${showPast ? 'Skrýt proběhlé' : `Proběhlé (${past.length})`}</button>
            ${showPast && html`<div class="cal-list mt-s past">${past.slice(0, 40).map((it) => html`<${CalRow} key=${it.key} it=${it} onOpen=${openIt} showDate hideCode />`)}</div>`}`}
        </${Card}>
        ${x && html`<${ExcelCard} x=${x} exams=${p.exams} snap=${store.single('excel')} />`}
        ${!known && html`<${Empty} icon="info" title="O tomto kódu zatím nic není">Přidej poznámku nebo termín, nebo načti Excel koordinace.</${Empty}>`}
        ${known && html`<p class="small"><button class="link" onClick=${toggleArchive}>${p.record && p.record.archived ? 'Vrátit do koordinace' : 'Ukončit koordinaci (skrýt ze seznamu)'}</button></p>`}
      </div>
    </div>
    ${pop && popNotes.length > 0 && html`<${PopupNotes} code=${code} notes=${popNotes} onClose=${() => setPop(false)} onEdit=${(n) => { setPop(false); setEditNote({ note: n }); }} />`}
    ${editNote && html`<${NoteEditor} note=${editNote.note || null} preset=${editNote.preset || null} onClose=${() => setEditNote(null)} />`}
    ${editEv && html`<${EventEditor} event=${editEv.event || null} preset=${editEv.preset || {}} onClose=${() => setEditEv(null)} />`}
    ${log && html`<${LogEditor} log=${log.log} preset=${log.preset || {}} onClose=${() => setLog(null)} />`}
  </div>`;
}
