// Hlídač lhůt: karta na Dnes, celá stránka a seznam u pacienta. Počítá se z posledního načteného Excelu.
import { html, useData, Icon, Card, PageHead, Empty } from './h.js';
import * as store from '../store.js';
import { allDeadlines, deadlinesOf, dueText, limits } from '../lhuty.js';
import { fmtDate, fmtShortDate } from '../util.js';

const STATUS_CLS = { over: 'red', today: 'orange', soon: 'warn', late: 'orange', ok: '' };

export function DeadlineRow({ d, showCode = true }) {
  return html`<a class=${'dl-row st-' + d.status} href=${'#/pacient/' + d.code}>
    <span class=${'chip ' + STATUS_CLS[d.status]}>${dueText(d)}</span>
    <div class="grow min0">${showCode && html`<b class="code">${d.code}</b> `}${d.label}${d.ft ? html` <span class="chip red">FT</span>` : ''}
      <div class="muted small">${d.status === 'late' ? `lhůta byla do ${fmtShortDate(d.due)}` : `do ${fmtShortDate(d.due)}`}</div></div>
  </a>`;
}

export function LhutyCard() {
  const snap = store.single('excel');
  const list = allDeadlines().filter((d) => ['over', 'today', 'soon', 'late'].includes(d.status));
  return html`<${Card} title="Lhůty" icon="clock" action=${html`<a class="btn sm ghost" href="#/lhuty">Všechny</a>`}>
    ${!snap ? html`<p class="muted small">Lhůty se počítají z Excelu. <a href="#/excel">Načti Excel</a>.</p>`
      : list.length ? html`<div class="dl-list">${list.slice(0, 6).map((d) => html`<${DeadlineRow} d=${d} />`)}</div>${list.length > 6 && html`<p class="muted small mt-s">a další ${list.length - 6}…</p>`}`
      : html`<p class="small okc"><${Icon} n="check" s=${16} /> V nejbližších 3 dnech žádná lhůta nekončí.</p>`}
  </${Card}>`;
}

export function LhutyPage() {
  useData();
  const snap = store.single('excel');
  const all = allDeadlines();
  const groups = [
    ['Po lhůtě', all.filter((d) => d.status === 'over')],
    ['Dnes', all.filter((d) => d.status === 'today')],
    ['Do 3 dnů', all.filter((d) => d.status === 'soon')],
    ['Onkoboard naplánovaný až po lhůtě', all.filter((d) => d.status === 'late')],
    ['Později', all.filter((d) => d.status === 'ok')],
  ].filter(([, l]) => l.length);
  return html`<div class="page narrow-page">
    <${PageHead} title="Lhůty" sub="Hlídač lhůt podle Excelu: 1. kontakt, kompletní vyšetření a závěr onkoboardu." />
    ${!snap ? html`<${Empty} icon="table" title="Zatím není načtený Excel">Lhůty se počítají z dne 0 a stavu pacientů v Excelu. <a href="#/excel">Načíst Excel</a></${Empty}>`
      : !all.length ? html`<${Empty} icon="check" title="Žádná hlídaná lhůta">U pacientů v koordinaci nic nečeká, nebo chybí den 0.</${Empty}>`
      : groups.map(([t, l]) => html`<section class="note-group"><h2>${t} <span class="count">${l.length}</span></h2><div class="dl-list">${l.map((d) => html`<${DeadlineRow} d=${d} />`)}</div></section>`)}
    ${snap && html`<div class="card mt"><p class="small"><b>Jak se počítá:</b> 1. kontakt do 2 pracovních dnů od dne 0 · vyšetření kompletní do 21 dnů (pankreas 14) · závěr onkoboardu do 7 dnů po vyšetřeních. Když jsou v Excelu jiné limity, platí ty z Excelu.</p>
      <p class="muted small">Počítá se z Excelu načteného ${fmtDate(new Date(snap.importedAt))}. Když něco vyřešíš, zapiš to do Excelu a načti ho znovu – lhůta zmizí.${snap.has && snap.has.kontakt1 ? '' : ' Tvoje verze Excelu nemá sloupec „1. kontakt s pacientem“, proto se 1. kontakt nehlídá.'}</p></div>`}
  </div>`;
}

/** U pacienta: všechny jeho lhůty (i vzdálené). */
export function PatientDeadlines({ code }) {
  const snap = store.single('excel');
  const p = snap && (snap.patients || []).find((x) => x.code === code);
  if (!p) return null;
  const list = deadlinesOf(p, snap);
  if (!list.length) return null;
  const L = limits(p);
  return html`<${Card} title="Lhůty" icon="clock">
    <div class="dl-list">${list.map((d) => html`<${DeadlineRow} d=${d} showCode=${false} />`)}</div>
    <p class="muted small mt-s">Den 0: ${fmtDate(new Date(p.den0))} · limity ${L.l1} prac. dny / ${L.st} dní / +${L.mdt} dní.</p>
  </${Card}>`;
}
