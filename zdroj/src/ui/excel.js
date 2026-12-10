// Excel: načtení přehledu (kódy pacientů, vyšetření, adresář) a přenos zapsaných kontaktů zpět do listu Kontakty.
import { html, useState, useData, Icon, Modal, Empty, Field, Card, PageHead, Segmented } from './h.js';
import * as store from '../store.js';
import { toast } from '../engine.js';
import { parseWorkbook, LISTS, logsToTSV, eventsToTSV } from '../excel-import.js';
import { copyText, fmtWhen, fmtDate, toDateInput, toTimeInput, fromInputs, normCode, PATIENT_RE, nowISO } from '../util.js';

export function logs() { return store.all('log').sort((a, b) => (b.at || '').localeCompare(a.at || '')); }

export function LogEditor({ log, preset = {}, onClose }) {
  const init = log || { at: nowISO(), channel: 'Telefon', withWhom: 'Pacient', reason: 'Objednání vyšetření', result: 'Vyřízeno', billed: '', ...preset };
  const d0 = new Date(init.at);
  const [date, setDate] = useState(toDateInput(d0));
  const [time, setTime] = useState(toTimeInput(d0));
  const [patient, setPatient] = useState(init.patient || '');
  const [channel, setChannel] = useState(init.channel);
  const [withWhom, setWith] = useState(init.withWhom);
  const [reason, setReason] = useState(init.reason);
  const [result, setResult] = useState(init.result);
  const [note, setNote] = useState(init.note || '');
  const [minutes, setMinutes] = useState(init.minutes || '');
  const [billed, setBilled] = useState(init.billed || '');
  const code = normCode(patient);
  const err = patient && !PATIENT_RE.test(code) ? 'Jen kód pacienta, např. MA-012.' : '';
  const save = async () => {
    if (err) return;
    await store.save({ ...(log || { type: 'log' }), type: 'log', at: fromInputs(date, time).toISOString(), patient: code, channel, withWhom, reason, result,
      note: note.trim(), minutes: minutes ? Number(minutes) : '', billed, exportedAt: log ? log.exportedAt || null : null });
    toast('Kontakt zapsán'); onClose();
  };
  const sel = (v, set, list) => html`<select value=${v} onChange=${(e) => set(e.target.value)}>${list.map((x) => html`<option>${x}</option>`)}</select>`;
  return html`<${Modal} title=${log ? 'Upravit kontakt' : 'Zapsat kontakt'} onClose=${onClose}
    footer=${html`${log && html`<button class="btn ghost danger" onClick=${async () => { if (confirm('Smazat kontakt?')) { await store.remove(log.id); onClose(); } }}><${Icon} n="trash" s=${16} /></button>`}
      <span class="grow" /><button class="btn ghost" onClick=${onClose}>Zrušit</button><button class="btn primary" onClick=${save}>Uložit</button>`}>
    <div class="grid2">
      <${Field} label="Datum"><input type="date" value=${date} onInput=${(e) => setDate(e.target.value)} /></${Field}>
      <${Field} label="Čas"><input type="time" value=${time} onInput=${(e) => setTime(e.target.value)} /></${Field}>
    </div>
    <${Field} label="Pacient (kód)" error=${err}><input value=${patient} onInput=${(e) => setPatient(e.target.value)} placeholder="PR-014" /></${Field}>
    <div class="grid2">
      <${Field} label="Kanál">${sel(channel, setChannel, LISTS.kanal)}</${Field}>
      <${Field} label="S kým">${sel(withWhom, setWith, LISTS.skym)}</${Field}>
      <${Field} label="Důvod">${sel(reason, setReason, LISTS.duvod)}</${Field}>
      <${Field} label="Výsledek">${sel(result, setResult, LISTS.vysledek)}</${Field}>
    </div>
    <${Field} label="Poznámka" hint="Bez jmen a diagnóz."><input value=${note} onInput=${(e) => setNote(e.target.value)} /></${Field}>
    <div class="grid2">
      <${Field} label="Délka (min)"><input type="number" min="0" inputmode="numeric" value=${minutes} onInput=${(e) => setMinutes(e.target.value)} /></${Field}>
      <${Field} label="Vykázán výkon koordinace">${sel(billed, setBilled, ['', 'Ano', 'Ne'])}</${Field}>
    </div>
  </${Modal}>`;
}

function ImportCard() {
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState(null);
  const [withNotes, setWithNotes] = useState(false);
  const onFile = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    setBusy(true); setRes(null);
    try { setRes(await parseWorkbook(f)); } catch (er) { toast('Soubor se nepodařilo přečíst: ' + er.message, 'warn'); }
    setBusy(false); e.target.value = '';
  };
  const apply = async () => {
    setBusy(true);
    await store.saveSingle('excel', { importedAt: nowISO(), fileName: res.fileName, patients: res.patients, exams: res.exams, has: res.has || {} });
    const old = store.all('contact').filter((c) => c.source === 'excel');
    const keep = new Set(res.contacts.map((c) => c.excelId));
    for (const c of old) if (!keep.has(c.excelId)) await store.remove(c.id);
    const byEx = new Map(old.map((c) => [c.excelId, c]));
    await store.saveMany(res.contacts.map((c) => ({ ...(byEx.get(c.excelId) || {}), type: 'contact', source: 'excel', ...c })));
    if (withNotes && res.notes.length) {
      const existing = new Set(store.all('note').map((n) => n.id));
      await store.saveMany(res.notes.filter((n) => !existing.has(n.id)).map((n) => ({ type: 'note', ...n })));
    }
    toast('Excel načten'); setRes(null); setBusy(false);
  };
  return html`<${Card} title="Načíst Excel" icon="upload">
    <p>Vyber soubor <b>Koordinace_onko_Motol</b>. Soubor se čte jen v tomto zařízení a nikam se neposílá.</p>
    <ul class="muted small">
      <li><b>Přenese se:</b> kód pacienta, fáze, semafor, upozornění, další krok a termín, datum MDT, otevřená vyšetření (podle kódu) a Adresář.</li>
      <li><b>Nepřenese se:</b> jména, rodná čísla, diagnózy, závěry MDT a poznámky. Ty zůstávají jen v Excelu.</li>
      <li>Do sloupce Další krok proto nepiš jména. Rodná čísla aplikace pro jistotu sama vymaže.</li>
    </ul>
    <label class="btn primary file"><${Icon} n="upload" /> ${busy ? 'Čtu…' : 'Vybrat soubor .xlsx'}<input type="file" accept=".xlsx,.xlsm" onChange=${onFile} disabled=${busy} /></label>
    ${res && html`<div class="preview mt">
      <b>${res.fileName}</b>
      <ul><li>Pacienti: ${res.patients.length} (otevřených ${res.patients.filter((p) => p.open && p.stav !== 'Uzavřený').length})</li>
        <li>Otevřená vyšetření: ${res.exams.length}</li><li>Adresář: ${res.contacts.length}</li><li>Zápisník v Excelu: ${res.notes.length}</li></ul>
      ${res.warnings.map((w) => html`<p class="warn">${w}</p>`)}
      ${res.notes.length > 0 && html`<label class="check"><input type="checkbox" checked=${withNotes} onChange=${(e) => setWithNotes(e.target.checked)} /> Přenést i zápisy ze Zápisníku v Excelu (bez duplicit)</label>`}
      <div class="row gap-s mt-s"><button class="btn primary" onClick=${apply} disabled=${busy}>Uložit do aplikace</button><button class="btn ghost" onClick=${() => setRes(null)}>Zrušit</button></div>
    </div>`}
  </${Card}>`;
}

export function ExcelPage() {
  useData();
  const [edit, setEdit] = useState(null);
  const [show, setShow] = useState('k-prenosu');
  const all = logs();
  const pending = all.filter((l) => !l.exportedAt);
  const list = show === 'k-prenosu' ? pending : all.slice(0, 200);
  const snap = store.single('excel');
  const copy = async () => {
    const ok = await copyText(logsToTSV([...pending].reverse()));
    toast(ok ? `Zkopírováno ${pending.length} řádků. V Excelu klikni na list Kontakty, do sloupce Datum v prvním prázdném řádku, a vlož (Ctrl+V).` : 'Kopírování se nepovedlo', ok ? 'ok' : 'warn');
  };
  const markDone = async () => {
    if (!confirm(`Označit ${pending.length} kontaktů jako přenesené do Excelu?`)) return;
    await store.saveMany(pending.map((l) => ({ ...l, exportedAt: nowISO() })));
    toast('Označeno jako přenesené');
  };
  return html`<div class="page">
    <${PageHead} title="Excel" sub="Excel zůstává hlavní evidencí. Aplikace z něj čte přehled a vrací do něj zapsané kontakty."
      actions=${html`<button class="btn primary" onClick=${() => setEdit({})}><${Icon} n="plus" /> Zapsat kontakt</button>`} />
    <${Card} title="Kontakty k přenesení do Excelu" icon="table" action=${html`<span class="count">${pending.length}</span>`}>
      <p class="muted small">Hovory, e-maily a schůzky si zapisuj tady (i z telefonu). Pak je najednou zkopíruješ do listu Kontakty (sloupce Datum až Délka).</p>
      <div class="row wrap gap-s mb">
        <button class="btn primary" disabled=${!pending.length} onClick=${copy}><${Icon} n="copy" /> Kopírovat pro Excel</button>
        <button class="btn ghost" disabled=${!pending.length} onClick=${markDone}><${Icon} n="check" /> Označit jako přenesené</button>
        <span class="grow" /><${Segmented} small value=${show} onChange=${setShow} options=${[['k-prenosu', 'K přenosu'], ['vse', 'Všechny']]} />
      </div>
      ${list.length ? html`<table class="tbl"><thead><tr><th>Kdy</th><th>Pacient</th><th>Kanál</th><th>S kým</th><th>Důvod</th><th>Výsledek</th><th></th></tr></thead><tbody>
        ${list.map((l) => html`<tr onClick=${() => setEdit(l)}><td>${fmtWhen(l.at)}</td><td class="code">${l.patient}</td><td>${l.channel}</td><td>${l.withWhom}</td><td>${l.reason}</td><td>${l.result}</td>
          <td>${l.exportedAt ? html`<span class="chip">v Excelu</span>` : ''}</td></tr>`)}</tbody></table>`
        : html`<${Empty} icon="table" title=${show === 'k-prenosu' ? 'Vše je přenesené' : 'Zatím žádné kontakty'} />`}
    </${Card}>
    <${EventsExportCard} />
    <${ImportCard} />
    ${snap && html`<p class="muted small">Naposledy načteno ${fmtDate(new Date(snap.importedAt))} ze souboru ${snap.fileName}: ${snap.patients.length} pacientů, ${snap.exams.length} vyšetření.
      <button class="link" onClick=${async () => { if (confirm('Smazat přehled z Excelu z aplikace? Excel zůstane beze změny.')) { await store.remove(snap.id); toast('Smazáno'); } }}>Smazat z aplikace</button></p>`}
    ${edit && html`<${LogEditor} log=${edit.id ? edit : null} onClose=${() => setEdit(null)} />`}
  </div>`;
}

/** Termíny vyšetření z kalendáře aplikace → list Vyšetření v Excelu (aby se nezadávaly dvakrát). */
export const pendingEvents = () => store.all('event').filter((e) => e.cat === 'vys' && e.patient && !e.personal && !e.exportedAt).sort((a, b) => String(a.start ?? '').localeCompare(String(b.start ?? '')));
function EventsExportCard() {
  const pending = pendingEvents();
  const copy = async () => {
    const ok = await copyText(eventsToTSV(pending));
    toast(ok ? `Zkopírováno ${pending.length} řádků. V Excelu otevři list Vyšetření, klikni do sloupce Pacient v prvním prázdném řádku a vlož (Ctrl+V).` : 'Kopírování se nepovedlo', ok ? 'ok' : 'warn');
  };
  const markDone = async () => {
    if (!confirm(`Označit ${pending.length} termínů jako přenesené do Excelu?`)) return;
    await store.saveMany(pending.map((e) => ({ ...e, exportedAt: nowISO() })));
    toast('Označeno jako přenesené');
  };
  return html`<${Card} title="Termíny vyšetření k přenesení do Excelu" icon="cal" action=${html`<span class="count">${pending.length}</span>`}>
    <p class="muted small">Vyšetření, která zapíšeš v Kalendáři (druh Vyšetření, s kódem pacienta), zkopíruješ najednou do listu Vyšetření (sloupce Pacient až Poznámka). Stav se vyplní „Objednáno“, datum indikace doplň v Excelu.</p>
    <div class="row wrap gap-s mb">
      <button class="btn primary" disabled=${!pending.length} onClick=${copy}><${Icon} n="copy" /> Kopírovat pro Excel</button>
      <button class="btn ghost" disabled=${!pending.length} onClick=${markDone}><${Icon} n="check" /> Označit jako přenesené</button>
    </div>
    ${pending.length ? html`<table class="tbl"><thead><tr><th>Kdy</th><th>Pacient</th><th>Vyšetření</th><th>Pracoviště</th></tr></thead><tbody>
      ${pending.map((e) => html`<tr><td>${fmtWhen(e.start)}</td><td class="code">${e.patient}</td><td>${e.title}</td><td>${e.place || ''}</td></tr>`)}</tbody></table>`
      : html`<p class="small okc"><${Icon} n="check" s=${16} /> Všechny termíny vyšetření jsou v Excelu.</p>`}
  </${Card}>`;
}
