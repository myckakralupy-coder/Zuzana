// Kalendář: co kdy který pacient má (termíny z aplikace i z Excelu), úkoly a osobní věci. Jen kódy pacientů.
import { html, useState, useEffect, useData, Icon, Modal, Field, Segmented, PageHead, Empty, nav } from './h.js';
import * as store from '../store.js';
import { toast } from '../engine.js';
import { collectItems, byDay, EVENT_CATS, CAT_LABEL, TITLE_HINTS, REMIND_BEFORE, eventRemindAt } from '../agenda.js';
import { NoteEditor, notifyHint } from './zapisnik.js';
import { startOfDay, addDays, isSameDay, toDateInput, toTimeInput, fromInputs, isHoliday, fmtTime, normCode, PATIENT_RE } from '../util.js';

const MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
const MONTHS_GEN = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
const WD = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];
const fDay = new Intl.DateTimeFormat('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long' });
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const parseD = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : startOfDay(); };
const mondayOf = (d) => addDays(startOfDay(d), -((d.getDay() + 6) % 7));
const fmtD = (d) => `${d.getDate()}. ${d.getMonth() + 1}.`;
const offDay = (d) => d.getDay() === 0 || d.getDay() === 6 || isHoliday(d);
function rangeTitle(a, b) {
  if (a.getMonth() === b.getMonth()) return `${a.getDate()}.–${b.getDate()}. ${MONTHS_GEN[a.getMonth()]} ${a.getFullYear()}`;
  return `${fmtD(a)} – ${fmtD(b)} ${b.getFullYear()}`;
}
const TYPES_KEY = 'zd-cal-types';
function loadTypes() {
  try { return { terminy: true, ukoly: true, osobni: true, ...JSON.parse(localStorage.getItem(TYPES_KEY) || '{}') }; } catch (e) { return { terminy: true, ukoly: true, osobni: true }; }
}

// ---------- řádek položky (kalendář, Dnes, karta pacienta)
export function CalRow({ it, onOpen, showDate = false, hideCode = false }) {
  const label = it.source === 'note' ? (it.personal ? 'Osobní · ' : '') + (it.sub || 'Úkol') : CAT_LABEL[it.cat] || '';
  const sub = it.source === 'note' ? '' : it.sub;
  return html`<div class=${'cal-row c-' + it.cat + (it.done ? ' done' : '')} role="button" tabIndex="0" onClick=${() => onOpen(it)} onKeyDown=${(e) => e.key === 'Enter' && onOpen(it)}>
    <span class="cal-time">${showDate && html`<span class="cal-date">${fmtD(it.at)}</span>`}${it.allDay ? (showDate ? '' : 'celý den') : fmtTime(it.at)}</span>
    <span class="cal-bar" />
    <div class="grow min0">
       <div class="cal-row-title">${it.code && !hideCode && html`<a class="chip code" href=${'#/pacient/' + it.code} onClick=${(e) => e.stopPropagation()}>${it.code}</a> `}${it.title}</div>
      <div class="cal-row-sub">${label}${sub ? ' · ' + sub : ''}${it.source === 'excel' && html` · <span class="src"><${Icon} n="table" s=${12} /> z Excelu</span>`}</div>
    </div>
    ${it.remind && !it.done && html`<span class="muted" title="S upozorněním"><${Icon} n="bell" s=${16} /></span>`}
  </div>`;
}

// ---------- měsíc
function MonthGrid({ day, from, to, days, onSelect }) {
  const cells = [];
  for (let d = new Date(from); d < to; d = addDays(d, 1)) cells.push(d);
  const today = startOfDay();
  return html`<div class="cal-month">
    ${WD.map((w, i) => html`<div class=${'cal-wd' + (i > 4 ? ' off' : '')}>${w}</div>`)}
    ${cells.map((d) => {
      const list = days[toDateInput(d)] || [];
      const cls = ['cal-cell', d.getMonth() !== day.getMonth() && 'other', isSameDay(d, today) && 'today', isSameDay(d, day) && 'sel', offDay(d) && 'off'].filter(Boolean).join(' ');
      return html`<button type="button" class=${cls} onClick=${() => onSelect(d)} aria-label=${fDay.format(d) + (list.length ? `, položek: ${list.length}` : '')} aria-pressed=${isSameDay(d, day)}>
        <span class="cal-dn">${d.getDate()}</span>
        ${list.length > 0 && html`<span class="cal-mini">${list.slice(0, 3).map((it) => html`<span class=${'cal-ev c-' + it.cat + (it.done ? ' done' : '')}>${!it.allDay && html`<b>${fmtTime(it.at)}</b> `}${it.code && html`<em>${it.code}</em> `}${it.title}</span>`)}${list.length > 3 && html`<span class="cal-more">+${list.length - 3} další</span>`}</span>
        <span class="cal-dots">${list.slice(0, 4).map((it) => html`<i class=${'c-' + it.cat} />`)}${list.length > 4 && html`<small>+${list.length - 4}</small>`}</span>`}
      </button>`;
    })}
  </div>`;
}
function DayPanel({ day, items, onOpen, onAdd }) {
  return html`<section class="cal-day">
    <div class="cal-day-head"><h3>${cap(fDay.format(day))}${isHoliday(day) && html` <span class="chip">svátek</span>`}</h3><span class="grow" />
      <button class="btn sm ghost" onClick=${onAdd}><${Icon} n="plus" s=${16} /> Termín na tento den</button></div>
    ${items.length ? html`<div class="cal-list">${items.map((it) => html`<${CalRow} key=${it.key} it=${it} onOpen=${onOpen} />`)}</div>`
      : html`<p class="muted small">Na tento den nic není.</p>`}
  </section>`;
}

// ---------- týden
function WeekView({ from, days, onOpen, onAdd }) {
  const today = startOfDay();
  return html`<div class="cal-week">${[0, 1, 2, 3, 4, 5, 6].map((i) => {
    const d = addDays(from, i), list = days[toDateInput(d)] || [];
    return html`<section class=${'cal-wcol' + (isSameDay(d, today) ? ' today' : '') + (offDay(d) ? ' off' : '')}>
      <header class="cal-wh"><b>${WD[i]}</b><span>${fmtD(d)}</span><span class="grow" />
        <button class="icon-btn sm" onClick=${() => onAdd(d)} aria-label=${'Přidat termín ' + fmtD(d)}><${Icon} n="plus" s=${16} /></button></header>
      ${list.length ? list.map((it) => html`<${CalRow} key=${it.key} it=${it} onOpen=${onOpen} />`) : html`<p class="muted small cal-none">nic</p>`}
    </section>`;
  })}</div>`;
}

// ---------- seznam (30 dní)
function AgendaList({ days, onOpen }) {
  const keys = Object.keys(days).sort();
  const today = startOfDay();
  if (!keys.length) return html`<${Empty} icon="cal" title="V tomto období nic není">Termín přidáš tlačítkem Termín.</${Empty}>`;
  return html`<div class="cal-agenda">${keys.map((k) => {
    const d = parseD(k);
    return html`<section class="cal-agenda-day"><h3 class=${isSameDay(d, today) ? 'today' : ''}>${cap(fDay.format(d))}</h3>
      <div class="cal-list">${days[k].map((it) => html`<${CalRow} key=${it.key} it=${it} onOpen=${onOpen} />`)}</div></section>`;
  })}</div>`;
}

function Legend() {
  return html`<div class="cal-legend">${['vys', 'mdt', 'op', 'kon', 'lecba', 'krok', 'ukol', 'osobni'].map((k) => html`<span><i class=${'c-' + k} />${CAT_LABEL[k]}</span>`)}</div>`;
}

// ---------- stránka
export function CalendarPage({ params }) {
  useData();
  const [view, setView] = useState(['mesic', 'tyden', 'seznam'].includes(params.v) ? params.v : 'mesic');
  const [day, setDay] = useState(parseD(params.d));
  const [q, setQ] = useState(params.p || '');
  const [types, setTypes] = useState(loadTypes);
  const [edit, setEdit] = useState(null);
  const [editNote, setEditNote] = useState(null);
  useEffect(() => {
    const qs = new URLSearchParams({ v: view, d: toDateInput(day) });
    if (q) qs.set('p', q);
    history.replaceState(history.state, '', '#/kalendar?' + qs.toString());
  }, [view, day, q]);
  const toggleType = (k) => { const t = { ...types, [k]: !types[k] }; setTypes(t); try { localStorage.setItem(TYPES_KEY, JSON.stringify(t)); } catch (e) { /* */ } };

  let from, to, title;
  if (view === 'mesic') {
    const first = new Date(day.getFullYear(), day.getMonth(), 1), last = new Date(day.getFullYear(), day.getMonth() + 1, 0);
    from = mondayOf(first); to = addDays(mondayOf(last), 7); title = cap(MONTHS[day.getMonth()]) + ' ' + day.getFullYear();
  } else if (view === 'tyden') {
    from = mondayOf(day); to = addDays(from, 7); title = rangeTitle(from, addDays(from, 6));
  } else {
    from = startOfDay(day); to = addDays(from, 30); title = rangeTitle(from, addDays(from, 29));
  }
  const qq = normCode(q).replace(/[^A-Z0-9]/g, '');
  const all = collectItems(from, to, { types });
  const items = qq ? all.filter((it) => it.code && it.code.replace('-', '').includes(qq)) : all;
  const days = byDay(items);

  const move = (dir) => {
    if (view === 'mesic') {
      const m = new Date(day.getFullYear(), day.getMonth() + dir, 1), t = startOfDay();
      setDay(t.getFullYear() === m.getFullYear() && t.getMonth() === m.getMonth() ? t : m);
    } else setDay(addDays(day, (view === 'tyden' ? 7 : 30) * dir));
  };
  const open = (it) => {
    if (it.source === 'event') setEdit({ event: it.ref });
    else if (it.source === 'note') setEditNote(it.ref);
    else nav('/pacient/' + it.code);
  };
  const addOn = (d) => setEdit({ preset: { date: toDateInput(d), patient: PATIENT_RE.test(fullCode(q)) ? fullCode(q) : '' } });

  return html`<div class="page cal">
    <${PageHead} title="Kalendář" sub="Termíny pacientů, úkoly a osobní věci. U pacientů jen kódy."
      actions=${html`<button class="btn primary" onClick=${() => addOn(day)}><${Icon} n="plus" /> Termín</button>`} />
    <div class="cal-toolbar">
      <div class="row gap-s cal-nav">
        <button class="icon-btn" onClick=${() => move(-1)} aria-label="Předchozí"><${Icon} n="left" /></button>
        <button class="btn sm" onClick=${() => setDay(startOfDay())}>Dnes</button>
        <button class="icon-btn" onClick=${() => move(1)} aria-label="Další"><${Icon} n="right" /></button>
        <h2 class="cal-title">${title}</h2>
      </div>
      <${Segmented} small value=${view} onChange=${setView} options=${[['mesic', 'Měsíc'], ['tyden', 'Týden'], ['seznam', 'Seznam']]} />
    </div>
    <div class="cal-filters">
      ${[['terminy', 'Termíny pacientů'], ['ukoly', 'Úkoly'], ['osobni', 'Osobní']].map(([k, l]) => html`<button type="button" class=${'chip toggle f-' + k + (types[k] ? ' on' : '')} aria-pressed=${!!types[k]} onClick=${() => toggleType(k)}><i />${l}</button>`)}
      <div class="search-box small cal-q"><${Icon} n="search" s=${16} /><input value=${q} onInput=${(e) => setQ(e.target.value)} placeholder="Kód pacienta nebo MA / PR / PA" aria-label="Filtrovat podle kódu pacienta" />
        ${q && html`<button class="icon-btn sm" onClick=${() => setQ('')} aria-label="Zrušit filtr"><${Icon} n="x" s=${16} /></button>`}</div>
    </div>
    ${view === 'mesic' && html`<${MonthGrid} day=${day} from=${from} to=${to} days=${days} onSelect=${setDay} />
      <${DayPanel} day=${day} items=${days[toDateInput(day)] || []} onOpen=${open} onAdd=${() => addOn(day)} />`}
    ${view === 'tyden' && html`<${WeekView} from=${from} days=${days} onOpen=${open} onAdd=${addOn} />`}
    ${view === 'seznam' && html`<${AgendaList} days=${days} onOpen=${open} />`}
    <${Legend} />
    ${edit && html`<${EventEditor} event=${edit.event} preset=${edit.preset} onClose=${() => setEdit(null)} />`}
    ${editNote && html`<${NoteEditor} note=${editNote} onClose=${() => setEditNote(null)} />`}
  </div>`;
}
const fullCode = (q) => normCode(q).replace(/^([A-Z]{2})-?(\d{3})$/, '$1-$2');

// ---------- editor termínu
export function EventEditor({ event = null, preset = {}, onClose }) {
  const isNew = !event || !event.id;
  const init = event || {};
  const pre = preset || {};
  const s0 = init.start ? new Date(init.start) : null;
  const [personal, setPersonal] = useState(isNew ? !!pre.personal : !!init.personal);
  const [cat, setCat] = useState(init.cat && init.cat !== 'osobni' ? init.cat : pre.cat || 'vys');
  const [title, setTitle] = useState(init.title || pre.title || '');
  const [patient, setPatient] = useState(init.patient || pre.patient || '');
  const [date, setDate] = useState(s0 ? toDateInput(s0) : pre.date || toDateInput(new Date()));
  const [time, setTime] = useState(s0 && !init.allDay ? toTimeInput(s0) : pre.time || '');
  const [place, setPlace] = useState(init.place || '');
  const [text, setText] = useState(init.text || '');
  const [before, setBefore] = useState(init.remindBefore == null ? (isNew && pre.personal ? '60' : '') : String(init.remindBefore));
  const code = normCode(patient).replace(/^([A-Z]{2})-?(\d{3})$/, '$1-$2');
  const codeErr = !personal && patient && !PATIENT_RE.test(code) ? 'Kód ve tvaru MA-012, PR-003 nebo PA-001. Jméno sem nepiš.' : '';
  const startISO = date ? fromInputs(date, time || '00:00').toISOString() : null;
  const remindAt = startISO ? eventRemindAt(startISO, !time, before) : null;
  const hint = remindAt ? (notifyHint({ type: 'event', personal, remindAt }) || 'Upozornění přijde ' + new Date(remindAt).toLocaleString('cs-CZ', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) + '.') : '';
  const save = async () => {
    if (codeErr) return;
    if (!title.trim()) { toast('Napiš, co se děje (např. CT břicha)', 'warn'); return; }
    if (!date) { toast('Vyber datum', 'warn'); return; }
    await store.save({
      ...(event && event.id ? event : {}), type: 'event', personal, cat: personal ? 'osobni' : cat, title: title.trim(), patient: personal ? '' : (PATIENT_RE.test(code) ? code : ''),
      start: startISO, allDay: !time, place: place.trim(), text: text.trim(), remindBefore: before === '' ? null : Number(before), remindAt,
    });
    toast(isNew ? 'Termín uložen' : 'Uloženo'); onClose();
  };
  const del = async () => { if (window.confirm('Smazat termín? Na ostatních zařízeních zmizí po synchronizaci.')) { await store.remove(event.id); toast('Smazáno'); onClose(); } };
  const hints = TITLE_HINTS[personal ? 'osobni' : cat] || [];
  return html`<${Modal} title=${isNew ? 'Nový termín' : 'Upravit termín'} onClose=${onClose}
    footer=${html`${!isNew && html`<button class="btn ghost danger" onClick=${del}><${Icon} n="trash" s=${16} /> Smazat</button>`}<span class="grow" />
      <button class="btn ghost" onClick=${onClose}>Zrušit</button><button class="btn primary" onClick=${save}>Uložit</button>`}>
    <${Segmented} value=${personal ? 'o' : 'p'} onChange=${(v) => setPersonal(v === 'o')} options=${[['p', 'Pracovní'], ['o', 'Osobní']]} />
    ${!personal && html`<${Field} label="Pacient (jen kód)" error=${codeErr} hint="Nech prázdné u termínu bez pacienta (porada, školení)."><input value=${patient} onInput=${(e) => setPatient(e.target.value)} placeholder="MA-012" autocapitalize="characters" /></${Field}>
      <div class="field"><span class="lbl">Druh</span><${Segmented} small value=${cat} onChange=${setCat} options=${EVENT_CATS} /></div>`}
    <${Field} label="Co"><input value=${title} onInput=${(e) => setTitle(e.target.value)} placeholder=${personal ? 'Např. Zubař' : 'Např. CT břicha'} /></${Field}>
    ${hints.length > 0 && html`<div class="row wrap gap-s">${hints.map((t) => html`<button type="button" class=${'chip btnchip' + (title === t ? ' on' : '')} onClick=${() => setTitle(t)}>${t}</button>`)}</div>`}
    <div class="row wrap gap-s mt-s ev-when">
      <label class="field"><span class="lbl">Datum</span><input type="date" value=${date} onInput=${(e) => setDate(e.target.value)} /></label>
      <label class="field"><span class="lbl">Čas</span><input type="time" value=${time} onInput=${(e) => setTime(e.target.value)} /></label>
      ${time ? html`<button type="button" class="link small" onClick=${() => setTime('')}>bez času (celý den)</button>` : html`<span class="hint">Bez času = celý den.</span>`}
    </div>
    <${Field} label="Kde" hint="Pracoviště, pavilon, patro. Bez jmen."><input value=${place} onInput=${(e) => setPlace(e.target.value)} placeholder=${personal ? '' : 'Např. Radiodiagnostika, pavilon D'} /></${Field}>
    <${Field} label="Upozornit" hint=${hint}><select value=${before} onChange=${(e) => setBefore(e.target.value)}>${REMIND_BEFORE.map(([v, l]) => html`<option value=${v}>${l}</option>`)}</select></${Field}>
    <${Field} label="Poznámka"><textarea rows="2" value=${text} onInput=${(e) => setText(e.target.value)} placeholder=${personal ? '' : 'Např. nalačno, přinést výsledky, objednat sanitku'} /></${Field}>
  </${Modal}>`;
}
