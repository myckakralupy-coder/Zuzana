// Předávka pro zástup: přehled pacientů v koordinaci, termínů, onkoboardů a úkolů na dobu nepřítomnosti.
// Jen kódy pacientů. K vytištění, zkopírování nebo odeslání e-mailem uvnitř nemocnice.
import { html, useState, useData, Icon, PageHead, Field } from './h.js';
import * as store from '../store.js';
import { toast } from '../engine.js';
import { collectItems, patientIndex } from '../agenda.js';
import { deadlinesOf, dueText, mdtBoard, activeExcel } from '../lhuty.js';
import { hospNumber } from './md.js';
import { profile } from './sablony.js';
import { startOfDay, addDays, toDateInput, fmtDate, fmtShortDate, fmtTime, copyText, nextWorkday, isWorkday } from '../util.js';

const parseD = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : startOfDay(); };
const fDay = new Intl.DateTimeFormat('cs-CZ', { weekday: 'short', day: 'numeric', month: 'numeric' });

function build(od, doD) {
  const from = startOfDay(od), to = addDays(startOfDay(doD), 1);
  const snap = store.single('excel');
  const idx = patientIndex();
  const pts = [...idx.values()].filter((p) => (p.excel ? activeExcel(p.excel) : !p.closed)).sort((a, b) => String(a.code ?? '').localeCompare(String(b.code ?? '')));
  const rows = pts.map((p) => {
    const x = p.excel || {};
    const dls = p.excel ? deadlinesOf(p.excel, snap, from).filter((d) => d.due < to || d.status === 'over') : [];
    const notes = p.notes.filter((n) => !n.done && !n.personal).map((n) => n.title || (n.text || '').split('\n')[0]).slice(0, 3);
    return { code: p.code, program: p.program, faze: x.faze || '', dalsi: x.dalsi || '', termin: x.termin ? fmtShortDate(new Date(x.termin)) : '',
      mdt: x.mdt ? fmtShortDate(new Date(x.mdt)) + (x.podklady === 'Ano' ? ' ✓' : '') : '', ceka: x.ceka || '', ft: !!x.ft,
      lhuty: dls.map((d) => `${d.label}: do ${fmtShortDate(d.due)}`).join('; '), notes, popup: p.notes.filter((n) => n.popup && !n.done).map((n) => n.title) };
  });
  const items = collectItems(from, to, { types: { terminy: true, ukoly: false, osobni: false } });
  const board = mdtBoard(from, to);
  const tasks = store.all('note').filter((n) => !n.done && !n.personal && !n.patient && n.remindAt && new Date(n.remindAt) < to).sort((a, b) => String(a.remindAt ?? '').localeCompare(String(b.remindAt ?? '')));
  return { from, to, rows, items, board, tasks, snap };
}

function toText(d, komu) {
  const me = profile();
  const L = [`PŘEDÁVKA KOORDINACE ONKOLOGICKÝCH PACIENTŮ`, `Zástup${komu ? ': ' + komu : ''} · ${fmtDate(d.from)} – ${fmtDate(addDays(d.to, -1))}`,
    `Připravila: ${me.jmeno} (${me.role}), linka ${me.linka}, ${fmtDate(new Date())}`,
    'Jen kódy pacientů. Jména a podrobnosti jsou v Excelu koordinace.', ''];
  L.push(`PACIENTI V KOORDINACI (${d.rows.length})`);
  for (const r of d.rows) {
    L.push(`• ${r.code} – ${r.program}${r.ft ? ', fast-track' : ''}${r.faze ? ' · ' + r.faze : ''}`);
    if (r.dalsi) L.push(`   další krok: ${r.dalsi}${r.termin ? ' (' + r.termin + ')' : ''}`);
    if (r.lhuty) L.push(`   lhůty: ${r.lhuty}`);
    if (r.mdt) L.push(`   onkoboard: ${r.mdt}${r.ceka ? ' · čeká se na: ' + r.ceka : ''}`);
    if (r.popup.length) L.push(`   DŮLEŽITÉ: ${r.popup.join('; ')}`);
    if (r.notes.length) L.push(`   poznámky: ${r.notes.join('; ')}`);
  }
  L.push('', 'TERMÍNY V OBDOBÍ');
  if (!d.items.length) L.push('– žádné');
  for (const it of d.items) L.push(`• ${fDay.format(it.at)} ${it.allDay ? '' : fmtTime(it.at) + ' '}${it.code ? it.code + ' ' : ''}${it.title}${it.sub ? ' · ' + it.sub : ''}`);
  L.push('', 'ONKOBOARD V OBDOBÍ');
  if (!d.board.length) L.push('– žádný');
  for (const g of d.board) L.push(`• ${fDay.format(g.at)}: ${g.patients.map((p) => p.code + (p.ready ? ' ✓' : ' (podklady se doplňují)')).join(', ')}`);
  L.push('', 'ÚKOLY BEZ PACIENTA');
  if (!d.tasks.length) L.push('– žádné');
  for (const n of d.tasks) L.push(`• ${fmtShortDate(new Date(n.remindAt))} ${n.title || n.text}`);
  const nums = [['Garant prs', 'garant_prs'], ['Garant kolorektum', 'garant_kolorektum'], ['Garant pankreas', 'garant_pankreas'], ['Organizace onkoboardu', 'mdt']]
    .map(([l, k]) => [l, hospNumber(k)]).filter(([, v]) => v);
  if (nums.length) { L.push('', 'KONTAKTY'); for (const [l, v] of nums) L.push(`• ${l}: ${v}`); }
  L.push('', 'Lhůty: 1. kontakt do 2 prac. dnů od dne 0 · vyšetření do 21 dnů (pankreas 14) · onkoboard do 7 dnů po vyšetřeních.');
  return L.join('\n');
}

export function PredavkaPage() {
  useData();
  const t = startOfDay();
  const [od, setOd] = useState(toDateInput(isWorkday(t) ? t : nextWorkday(t)));
  const [doD, setDo] = useState(toDateInput(addDays(t, 7)));
  const [komu, setKomu] = useState('');
  const d = build(parseD(od), parseD(doD));
  const text = toText(d, komu.trim());
  const copy = async () => toast((await copyText(text)) ? 'Předávka zkopírovaná' : 'Kopírování se nepovedlo');
  const mail = 'mailto:?subject=' + encodeURIComponent('Předávka koordinace ' + fmtShortDate(d.from) + '–' + fmtShortDate(addDays(d.to, -1))) + '&body=' + encodeURIComponent(text);
  return html`<div class="page">
    <${PageHead} title="Předávka pro zástup" sub="Když budeš pryč: přehled pacientů, termínů, onkoboardů a úkolů. Jen kódy – jména má zástup v Excelu." />
    <div class="card no-print">
      <div class="row wrap gap-s">
        <label class="field"><span class="lbl">Od</span><input type="date" value=${od} onInput=${(e) => setOd(e.target.value)} /></label>
        <label class="field"><span class="lbl">Do</span><input type="date" value=${doD} onInput=${(e) => setDo(e.target.value)} /></label>
        <${Field} label="Kdo zastupuje (nepovinné)"><input value=${komu} onInput=${(e) => setKomu(e.target.value)} placeholder="Jméno kolegyně" /></${Field}>
      </div>
      <div class="row wrap gap-s mt-s">
        <button class="btn primary" onClick=${() => window.print()}><${Icon} n="file" s=${16} /> Vytisknout</button>
        <button class="btn" onClick=${copy}><${Icon} n="copy" s=${16} /> Zkopírovat</button>
        <a class="btn" href=${mail}><${Icon} n="mail" s=${16} /> Otevřít v e-mailu</a>
      </div>
      <p class="muted small mt-s">Posílej jen v rámci nemocnice (pracovní e-mail). Nepatří do soukromých e-mailů ani chatů.</p>
    </div>
    <article class="print-area handover">
      <h2>Předávka koordinace onkologických pacientů</h2>
      <p class="small">Zástup${komu ? ': ' + komu : ''} · ${fmtDate(d.from)} – ${fmtDate(addDays(d.to, -1))} · připravila ${profile().jmeno}, linka ${profile().linka}. Jen kódy pacientů.</p>
      <h3>Pacienti v koordinaci (${d.rows.length})</h3>
      ${d.rows.length ? html`<table class="tbl handover-tbl"><thead><tr><th>Kód</th><th>Fáze a další krok</th><th>Lhůty</th><th>Onkoboard</th><th>Poznámky</th></tr></thead><tbody>
        ${d.rows.map((r) => html`<tr><td><b>${r.code}</b><br /><span class="small">${r.program}${r.ft ? ' · FT' : ''}</span></td>
          <td>${r.faze}${r.dalsi && html`<br /><span class="small">→ ${r.dalsi}${r.termin ? ' (' + r.termin + ')' : ''}</span>`}</td>
          <td class="small">${r.lhuty || '–'}</td><td class="small">${r.mdt || '–'}${r.ceka && html`<br />čeká: ${r.ceka}`}</td>
          <td class="small">${r.popup.length > 0 && html`<b>! ${r.popup.join('; ')}</b><br />`}${r.notes.join('; ')}</td></tr>`)}</tbody></table>` : html`<p class="muted">Žádní pacienti v koordinaci.</p>`}
      <h3>Termíny v období</h3>
      ${d.items.length ? html`<ul>${d.items.map((it) => html`<li>${fDay.format(it.at)} ${it.allDay ? '' : fmtTime(it.at)} ${it.code && html`<b>${it.code}</b>`} ${it.title}${it.sub ? ' · ' + it.sub : ''}</li>`)}</ul>` : html`<p class="muted">Žádné.</p>`}
      <h3>Onkoboard v období</h3>
      ${d.board.length ? html`<ul>${d.board.map((g) => html`<li>${fDay.format(g.at)}: ${g.patients.map((p) => p.code + (p.ready ? ' ✓' : ' (podklady se doplňují)')).join(', ')}</li>`)}</ul>` : html`<p class="muted">Žádný.</p>`}
      <h3>Úkoly bez pacienta</h3>
      ${d.tasks.length ? html`<ul>${d.tasks.map((n) => html`<li>${fmtShortDate(new Date(n.remindAt))} ${n.title || n.text}</li>`)}</ul>` : html`<p class="muted">Žádné.</p>`}
      <p class="small muted">Lhůty: 1. kontakt do 2 pracovních dnů od dne 0 · vyšetření do 21 dnů (pankreas 14) · onkoboard do 7 dnů po vyšetřeních.</p>
    </article>
  </div>`;
}
