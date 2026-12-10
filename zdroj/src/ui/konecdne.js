// Konec dne: co se povedlo, co zůstalo (hotovo / na zítra), co čeká zítra – a uzavřít den.
import { html, useState, useData, Icon, Card, PageHead } from './h.js';
import * as store from '../store.js';
import { toast } from '../engine.js';
import { collectItems } from '../agenda.js';
import { allDeadlines, mdtBoard, dayId, dueText } from '../lhuty.js';
import { toggleDone } from './zapisnik.js';
import { CalRow } from './kalendar.js';
import { WinEditor } from './prinos.js';
import { startOfDay, addDays, toDateInput, nextWorkday, atTime, nowISO, fmtTime, plural, fmtLongDay } from '../util.js';

const BYE = ['Dnešek je za tebou. Co nestihneš, počká v Zápisníku.', 'Hotovo. Teď vypni hlavu – pacienti jsou zapsaní a lhůty hlídá aplikace.',
  'Díky za dnešek. Zítra začneš s přehledem.', 'Den je uzavřený. Hezký večer!'];

export function KonecDnePage() {
  useData();
  const [win, setWin] = useState(false);
  const today = startOfDay(), key = toDateInput(today);
  const rec = store.get(dayId(key));
  const closed = !!(rec && rec.closedAt);
  const doneToday = store.all('note').filter((n) => n.done && n.doneAt && toDateInput(new Date(n.doneAt)) === key);
  const winsToday = store.all('win').filter((w) => toDateInput(new Date(w.at)) === key);
  const open = store.all('note').filter((n) => !n.done && n.remindAt && new Date(n.remindAt) < addDays(today, 1)).sort((a, b) => String(a.remindAt ?? '').localeCompare(String(b.remindAt ?? '')));
  const tmr = nextWorkday(today);
  const tItems = collectItems(tmr, addDays(tmr, 1), { types: { terminy: true, ukoly: true, osobni: true } });
  const tMdt = mdtBoard(tmr, addDays(tmr, 1))[0];
  const tDl = allDeadlines(tmr).filter((d) => d.status === 'today' || d.status === 'over');
  const moveTomorrow = async (n) => {
    const d = new Date(n.remindAt);
    await store.save({ ...n, remindAt: atTime(tmr, d.getHours() || 8, d.getHours() ? d.getMinutes() : 0).toISOString() });
    toast('Přesunuto na ' + fmtLongDay(tmr));
  };
  const close = async () => {
    await store.save({ ...(rec || {}), id: dayId(key), type: 'den', date: key, closedAt: nowISO(), done: doneToday.length, wins: winsToday.length });
  };
  const reopen = async () => { await store.save({ ...rec, closedAt: null }); };
  const bye = BYE[today.getDate() % BYE.length];
  return html`<div class="page narrow-page">
    <${PageHead} title="Konec dne" sub=${fmtLongDay(today)} />
    ${closed && html`<div class="card day-closed"><h2><${Icon} n="moon" /> ${bye}</h2><p class="muted small">Den uzavřený v ${fmtTime(new Date(rec.closedAt))}. <button class="link" onClick=${reopen}>Otevřít znovu</button></p></div>`}
    <${Card} title="Co se dnes povedlo" icon="star">
      ${doneToday.length + winsToday.length ? html`<ul class="plain">${[...winsToday.map((w) => html`<li><${Icon} n="star" s=${14} /> ${w.text}</li>`), ...doneToday.map((n) => html`<li><${Icon} n="check" s=${14} /> ${n.title || n.text}${n.patient ? ' · ' + n.patient : ''}</li>`)]}</ul>`
        : html`<p class="muted small">Zatím nic odškrtnutého. I telefonát, který nevyšel, je práce – zapiš si ho.</p>`}
      <button class="btn sm mt-s" onClick=${() => setWin(true)}><${Icon} n="plus" s=${16} /> Zapsat do Deníku přínosu</button>
    </${Card}>
    <${Card} title=${`Co zůstalo otevřené (${open.length})`} icon="note">
      ${open.length ? html`<div class="left-list">${open.map((n) => html`<div class="left-row">
          <div class="grow min0"><div>${n.title || n.text}</div><div class="muted small">${n.patient || (n.personal ? 'osobní' : '')}${n.patient || n.personal ? ' · ' : ''}${fmtTime(new Date(n.remindAt))}${new Date(n.remindAt) < today ? ' · po termínu' : ''}</div></div>
          <button class="btn sm" onClick=${() => toggleDone(n)}><${Icon} n="check" s=${14} /> Hotovo</button>
          <button class="btn sm ghost" onClick=${() => moveTomorrow(n)}>Na ${tmr.getDay() === 1 && today.getDay() === 5 ? 'pondělí' : 'zítra'}</button></div>`)}</div>`
        : html`<p class="small okc"><${Icon} n="check" s=${16} /> Nic nezůstalo viset.</p>`}
    </${Card}>
    <${Card} title=${'Příště: ' + fmtLongDay(tmr)} icon="cal">
      ${tMdt && html`<p><b>Onkoboard</b>: ${tMdt.patients.length} ${plural(tMdt.patients.length, 'pacient', 'pacienti', 'pacientů')}${tMdt.patients.some((p) => !p.ready) ? html` – <a href=${'#/onkoboard?d=' + tMdt.date}>zkontroluj podklady</a>` : ' ✓'}</p>`}
      ${tDl.length > 0 && html`<p><b>Lhůty</b>: ${tDl.map((d) => `${d.code} ${d.label.toLowerCase()} (${dueText({ ...d, days: d.days })})`).join('; ')}</p>`}
      ${tItems.length ? html`<div class="cal-list">${tItems.map((it) => html`<${CalRow} key=${it.key} it=${it} onOpen=${() => (location.hash = '#/kalendar?v=seznam&d=' + toDateInput(tmr))} />`)}</div>`
        : !tMdt && !tDl.length ? html`<p class="muted small">Zatím nic naplánovaného.</p>` : ''}
    </${Card}>
    ${!closed && html`<div class="row end"><button class="btn primary big" onClick=${close}><${Icon} n="moon" s=${18} /> Uzavřít den</button></div>`}
    ${win && html`<${WinEditor} onClose=${() => setWin(false)} />`}
  </div>`;
}

/** Malá karta na obrazovku Dnes – odpoledne. */
export function KonecDneCard() {
  const now = new Date();
  if (now.getHours() < 13) return null;
  const rec = store.get(dayId(toDateInput(now)));
  if (rec && rec.closedAt) return html`<p class="muted small center"><${Icon} n="moon" s=${14} /> Den je uzavřený. Hezký večer!</p>`;
  return html`<a class="card konec-link" href="#/konec-dne"><${Icon} n="moon" s=${20} /><div class="grow"><b>Konec dne</b><div class="muted small">Pár minut: co se povedlo, co zůstalo, co zítra.</div></div><${Icon} n="right" s=${18} /></a>`;
}
