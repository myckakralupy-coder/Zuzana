// Zápisník s upomínkami. Položka: {type:'note', kind, title, text, patient, remindAt, done, doneAt, outcome,
//   personal (osobní, bez pacienta), repeat ('' | den | pracden | tyden | mesic), popup (vyskočí při otevření karty pacienta)}
import { html, useState, useData, Icon, Modal, Empty, Segmented, Field, PageHead } from './h.js';
import * as store from '../store.js';
import { toast } from '../engine.js';
import {
  startOfDay, addDays, toDateInput, toTimeInput, fromInputs, fmtWhen, atTime, nextWorkday, addMinutes,
  normCode, PATIENT_RE, nowISO,
} from '../util.js';
import { REPEATS, REPEAT_LABEL, nextOccurrence, notifyAt, notifyCfg } from '../agenda.js';
import { fold } from '../kb/search.js';

export const KINDS = ['Upomínka', 'Úkol', 'Hovor', 'Poznámka', 'Ke studiu'];
const KIND_ICON = { 'Upomínka': 'bell', 'Úkol': 'check', 'Hovor': 'phone', 'Poznámka': 'note', 'Ke studiu': 'cap' };

export function notes() { return store.all('note'); }
export function groupNotes(list) {
  const now = new Date(), t0 = startOfDay(now), t1 = addDays(t0, 1), t2 = addDays(t0, 2), t7 = addDays(t0, 8);
  const g = { overdue: [], today: [], tomorrow: [], week: [], later: [], nodate: [], done: [] };
  for (const n of list) {
    if (n.done) { g.done.push(n); continue; }
    if (!n.remindAt) { g.nodate.push(n); continue; }
    const d = new Date(n.remindAt);
    if (d < now && (d < t0 || hasTime(d))) g.overdue.push(n);
    else if (d < t1) g.today.push(n);
    else if (d < t2) g.tomorrow.push(n);
    else if (d < t7) g.week.push(n);
    else g.later.push(n);
  }
  const byTime = (a, b) => (a.remindAt || '').localeCompare(b.remindAt || '');
  for (const k of Object.keys(g)) g[k].sort(k === 'done' ? (a, b) => (b.doneAt || '').localeCompare(a.doneAt || '') : k === 'nodate' ? (a, b) => (b.createdAt || '').localeCompare(a.createdAt || '') : byTime);
  return g;
}
const hasTime = (d) => !(d.getHours() === 0 && d.getMinutes() === 0);
export const isOverdue = (n) => !n.done && n.remindAt && new Date(n.remindAt) < new Date();

/** Odškrtnutí. Opakovaný úkol se neuzavře, jen se posune na další termín. */
export async function toggleDone(n) {
  if (!n.done && n.repeat && n.remindAt) {
    const next = nextOccurrence(n.remindAt, n.repeat, new Date());
    if (next) {
      await store.save({ ...n, remindAt: next.toISOString(), lastDoneAt: nowISO() });
      toast('Hotovo ✓ Příště ' + fmtWhen(next.toISOString()));
      return;
    }
  }
  await store.save({ ...n, done: !n.done, doneAt: !n.done ? nowISO() : null });
  if (!n.done) toast('Hotovo ✓');
}

// ---------- řádek
export function NoteRow({ n, onEdit, hideCode = false }) {
  const over = isOverdue(n);
  const link = (n.text || '').match(/#\/prirucka\/h\/([a-z0-9-]+)/);
  return html`<div class=${'note-row' + (n.done ? ' done' : '') + (over ? ' over' : '') + (n.personal ? ' personal' : '')}>
    <button class="tick big" aria-pressed=${!!n.done} aria-label=${n.done ? 'Vrátit' : 'Hotovo'} onClick=${() => toggleDone(n)}>${n.done && html`<${Icon} n="check" s=${16} />`}</button>
    <div class="grow" onClick=${() => onEdit(n)} role="button" tabIndex="0" onKeyDown=${(e) => e.key === 'Enter' && onEdit(n)}>
      <div class="note-title">${n.title || (n.text || '').split('\n')[0] || 'Bez názvu'}</div>
      <div class="note-meta">
        <span class="chip"><${Icon} n=${KIND_ICON[n.kind] || 'note'} s=${12} /> ${n.kind || 'Poznámka'}</span>
        ${n.personal && html`<span class="chip personal"><${Icon} n="home" s=${12} /> Osobní</span>`}
        ${n.patient && !hideCode && html`<a class="chip code link" href=${'#/pacient/' + n.patient} onClick=${(e) => e.stopPropagation()} title="Otevřít kartu pacienta">${n.patient}</a>`}
        ${n.popup && !n.done && html`<span class="chip warn" title="Vyskočí při otevření karty pacienta"><${Icon} n="flag" s=${12} /> vyskočí</span>`}
        ${n.remindAt && html`<span class=${'when' + (over ? ' red' : '')}><${Icon} n="clock" s=${12} /> ${fmtWhen(n.remindAt)}</span>`}
        ${n.repeat && html`<span class="when" title=${REPEAT_LABEL[n.repeat]}><${Icon} n="repeat" s=${12} /> ${REPEAT_LABEL[n.repeat].replace('Každý ', '').replace('každý ', '')}</span>`}
        ${n.outcome && html`<span class="muted small">→ ${n.outcome}</span>`}
      </div>
    </div>
    ${link && html`<a class="icon-btn" href=${'#/prirucka/h/' + link[1]} title="Otevřít postup"><${Icon} n="book" s=${18} /></a>`}
  </div>`;
}

/** Krátká věta, kdy upozornění opravdu přijde (povolené hodiny, vypnuté druhy). */
export function notifyHint(item) {
  if (!item.remindAt) return '';
  const at = notifyAt({ ...item, done: false }, notifyCfg());
  if (!at) return 'Tenhle druh upozornění máš vypnutý (Nastavení → Upozornění). V aplikaci ho uvidíš.';
  if (Math.abs(new Date(at) - new Date(item.remindAt)) > 60000) return `Je to mimo povolené hodiny, upozornění přijde ${fmtWhen(at)}.`;
  return '';
}

// ---------- editor
export function NoteEditor({ note, preset = null, onClose }) {
  const isNew = !note || !note.id;
  const init = note || preset || {};
  const d0 = init.remindAt ? new Date(init.remindAt) : null;
  const [personal, setPersonal] = useState(!!init.personal);
  const [kind, setKind] = useState(init.kind || 'Upomínka');
  const [title, setTitle] = useState(init.title || '');
  const [text, setText] = useState(init.text || '');
  const [patient, setPatient] = useState(init.patient || '');
  const [date, setDate] = useState(d0 ? toDateInput(d0) : '');
  const [time, setTime] = useState(d0 && hasTime(d0) ? toTimeInput(d0) : '');
  const [repeat, setRepeat] = useState(init.repeat || '');
  const [popup, setPopup] = useState(!!init.popup);
  const [done, setDone] = useState(!!init.done);
  const [outcome, setOutcome] = useState(init.outcome || '');
  const code = normCode(patient).replace(/^([A-Z]{2})-?(\d{3})$/, '$1-$2');
  const nameLike = patient && !PATIENT_RE.test(code) && /[a-záčďéěíňóřšťúůýž]{3,}\s+[a-záčďéěíňóřšťúůýž]{2,}/i.test(patient);
  const codeErr = !personal && patient && !PATIENT_RE.test(code) ? (nameLike ? 'Sem patří jen kód pacienta (MA-012), ne jméno.' : 'Kód ve tvaru MA-012, PR-003 nebo PA-001.') : '';
  const setQuick = (d) => { setDate(toDateInput(d)); setTime(toTimeInput(d)); };
  const remindAt = date ? fromInputs(date, time || '08:00').toISOString() : null;
  const hint = notifyHint({ type: 'note', personal, remindAt });
  const save = async () => {
    if (codeErr) return;
    if (!title.trim() && !text.trim()) { toast('Napiš, co udělat', 'warn'); return; }
    const pc = personal ? '' : (code || '');
    await store.save({
      ...(note && note.id ? note : { type: 'note' }), type: 'note', kind, title: title.trim(), text: text.trim(), patient: pc, personal,
      remindAt, repeat: remindAt ? repeat : '', popup: !!(pc && popup), done, doneAt: done ? (init.doneAt || nowISO()) : null, outcome: outcome.trim(),
    });
    toast(isNew ? 'Zapsáno' : 'Uloženo'); onClose();
  };
  const del = async () => { if (confirmDel()) { await store.remove(note.id); toast('Smazáno'); onClose(); } };
  const now = new Date();
  return html`<${Modal} title=${isNew ? (personal ? 'Nový osobní zápis' : 'Nový zápis') : 'Upravit zápis'} onClose=${onClose}
    footer=${html`${!isNew && html`<button class="btn ghost danger" onClick=${del}><${Icon} n="trash" s=${16} /> Smazat</button>`}<span class="grow" />
      <button class="btn ghost" onClick=${onClose}>Zrušit</button><button class="btn primary" onClick=${save}>Uložit</button>`}>
    <div class="row wrap gap-s">
      <${Segmented} value=${personal ? 'o' : 'p'} onChange=${(v) => setPersonal(v === 'o')} options=${[['p', 'Pracovní'], ['o', 'Osobní']]} />
    </div>
    <div class="mt-s"><${Segmented} value=${kind} onChange=${setKind} options=${KINDS.map((k) => [k, k])} small /></div>
    <${Field} label="Co udělat"><input value=${title} onInput=${(e) => setTitle(e.target.value)} placeholder=${personal ? 'Např. Vyzvednout boty z opravy' : 'Např. Zavolat na patologii kvůli histologii'} autofocus /></${Field}>
    ${!personal && html`<${Field} label="Pacient (jen kód)" error=${codeErr} hint="Jméno a diagnóza patří jen do Excelu."><input value=${patient} onInput=${(e) => setPatient(e.target.value)} placeholder="MA-012" autocapitalize="characters" /></${Field}>
      ${PATIENT_RE.test(code) && html`<label class="check"><input type="checkbox" checked=${popup} onChange=${(e) => setPopup(e.target.checked)} /> <span><b>Vyskočí při otevření karty ${code}</b><br /><span class="muted small">Hodí se na důležité věci: „volat jen dceři“, „potřebuje tlumočníka“, „čeká na histologii“.</span></span></label>`}`}
    <${Field} label="Poznámka"><textarea rows="3" value=${text} onInput=${(e) => setText(e.target.value)} placeholder=${personal ? '' : 'Podrobnosti bez jmen a rodných čísel'} /></${Field}>
    <div class="field"><span class="lbl">Připomenout</span>
      <div class="row wrap gap-s">
        <button type="button" class="chip btnchip" onClick=${() => setQuick(addMinutes(now, 60))}>Za hodinu</button>
        <button type="button" class="chip btnchip" onClick=${() => setQuick(atTime(now, 14))}>Dnes 14:00</button>
        <button type="button" class="chip btnchip" onClick=${() => setQuick(atTime(nextWorkday(now), 8))}>Další prac. den 8:00</button>
        <button type="button" class="chip btnchip" onClick=${() => setQuick(atTime(addDays(now, 7), 8))}>Za týden</button>
        ${date && html`<button type="button" class="chip btnchip" onClick=${() => { setDate(''); setTime(''); setRepeat(''); }}>Bez termínu</button>`}
      </div>
      <div class="row gap-s mt-s"><input type="date" value=${date} onInput=${(e) => setDate(e.target.value)} aria-label="Datum" /><input type="time" value=${time} onInput=${(e) => setTime(e.target.value)} aria-label="Čas" /></div>
      ${hint && html`<span class="hint">${hint}</span>`}
    </div>
    ${date && html`<${Field} label="Opakovat" hint=${repeat ? 'Po odškrtnutí se úkol posune na další termín.' : ''}><select value=${repeat} onChange=${(e) => setRepeat(e.target.value)}>${REPEATS.map(([v, l]) => html`<option value=${v}>${l}</option>`)}</select></${Field}>`}
    ${!isNew && html`<label class="check"><input type="checkbox" checked=${done} onChange=${(e) => setDone(e.target.checked)} /> Hotovo</label>
      <${Field} label="Jak to dopadlo"><input value=${outcome} onInput=${(e) => setOutcome(e.target.value)} placeholder="Např. Histologie bude ve čtvrtek" /></${Field}>`}
  </${Modal}>`;
}
function confirmDel() { return window.confirm('Opravdu smazat? Na ostatních zařízeních zmizí po synchronizaci.'); }

// ---------- rychlé zapsání (Dnes)
export function QuickAdd() {
  const [v, setV] = useState('');
  const [when, setWhen] = useState('');
  const [personal, setPersonal] = useState(false);
  const add = async () => {
    const t = v.trim(); if (!t) return;
    const m = personal ? null : t.match(/\b(MA|PR|PA)[- ]?(\d{3})\b/i);
    const now = new Date();
    const at = when === 'hod' ? addMinutes(now, 60) : when === '14' ? atTime(now, 14) : when === 'zitra' ? atTime(nextWorkday(now), 8) : null;
    await store.save({ type: 'note', kind: at ? 'Upomínka' : 'Poznámka', title: t, text: '', patient: m ? `${m[1].toUpperCase()}-${m[2]}` : '', personal, remindAt: at ? at.toISOString() : null, done: false });
    setV(''); setWhen(''); toast(at ? 'Upomínka nastavená ' + fmtWhen(at.toISOString()) : personal ? 'Zapsáno mezi osobní' : 'Zapsáno do zápisníku');
  };
  return html`<div class="quick-add">
    <input value=${v} onInput=${(e) => setV(e.target.value)} onKeyDown=${(e) => e.key === 'Enter' && add()} placeholder=${personal ? 'Osobní poznámka nebo úkol…' : 'Rychle si zapiš… (kód pacienta se pozná sám, např. PR-014)'} aria-label="Rychlý zápis" />
    <div class="row wrap gap-s"><${Segmented} small value=${when} onChange=${(x) => setWhen(when === x ? '' : x)} options=${[['hod', 'Za hodinu'], ['14', 'Ve 14:00'], ['zitra', 'Další prac. den']]} />
      <button type="button" class=${'chip btnchip' + (personal ? ' on' : '')} aria-pressed=${personal} onClick=${() => setPersonal(!personal)}><${Icon} n="home" s=${14} /> Osobní</button>
      <span class="grow" /><button class="btn primary sm" onClick=${add}><${Icon} n="plus" s=${16} /> Zapsat</button></div>
  </div>`;
}

// ---------- stránka
export function ZapisnikPage({ params }) {
  useData();
  const [filter, setFilter] = useState(params.f === 'osobni' || params.f === 'hotovo' ? params.f : 'prace');
  const [q, setQ] = useState(params.p || '');
  const [edit, setEdit] = useState(null);
  const all = notes();
  const fq = fold(q.trim());
  const match = (n) => !fq || fold([n.title, n.text, n.patient, n.kind, n.outcome].join(' ')).includes(fq);
  const work = all.filter((n) => !n.personal && match(n)), mine = all.filter((n) => n.personal && match(n));
  const gWork = groupNotes(work), gMine = groupNotes(mine);
  const g = filter === 'osobni' ? gMine : gWork;
  const SECT = [['overdue', 'Po termínu', 'red'], ['today', 'Dnes', ''], ['tomorrow', 'Zítra', ''], ['week', 'Do týdne', ''], ['later', 'Později', ''], ['nodate', 'Bez termínu', '']];
  const cnt = (gg) => SECT.reduce((a, [k]) => a + gg[k].length, 0);
  const active = cnt(g);
  const done = [...gWork.done, ...gMine.done].sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || ''));
  return html`<div class="page">
    <${PageHead} title="Zápisník" sub="Upomínky, úkoly, hovory a poznámky – pracovní i osobní. U pacientů jen kódy."
      actions=${html`<button class="btn primary" onClick=${() => setEdit({ preset: { personal: filter === 'osobni', kind: filter === 'osobni' ? 'Úkol' : 'Upomínka' } })}><${Icon} n="plus" /> Nový</button>`} />
    <div class="row wrap gap-s mb">
      <${Segmented} small value=${filter} onChange=${setFilter} options=${[['prace', `Pracovní ${cnt(gWork)}`], ['osobni', `Osobní ${cnt(gMine)}`], ['hotovo', `Hotové ${done.length}`]]} />
      <div class="search-box small grow"><${Icon} n="search" s=${18} /><input type="search" value=${q} onInput=${(e) => setQ(e.target.value)} placeholder="Hledat (text, kód pacienta)…" /></div>
    </div>
    ${filter !== 'hotovo' ? (active ? SECT.filter(([k]) => g[k].length).map(([k, t, cls]) => html`<section class="note-group">
        <h2 class=${cls}>${t} <span class="count">${g[k].length}</span></h2>
        ${g[k].map((n) => html`<${NoteRow} key=${n.id} n=${n} onEdit=${(x) => setEdit({ note: x })} />`)}</section>`)
      : html`<${Empty} icon=${filter === 'osobni' ? 'home' : 'note'} title=${filter === 'osobni' ? 'Žádné osobní úkoly' : 'Nic nečeká'}>${filter === 'osobni'
        ? 'Osobní věci (lékař, nákup, narozeniny…) si zapiš tlačítkem Nový. Upozornění ti přijdou stejně jako pracovní.'
        : 'Nový zápis přidáš tlačítkem Nový nebo na obrazovce Dnes.'}</${Empty}>`)
    : (done.length ? done.slice(0, 200).map((n) => html`<${NoteRow} key=${n.id} n=${n} onEdit=${(x) => setEdit({ note: x })} />`) : html`<${Empty} title="Zatím nic hotového" />`)}
    ${edit && html`<${NoteEditor} note=${edit.note || null} preset=${edit.preset || null} onClose=${() => setEdit(null)} />`}
  </div>`;
}
