// Onkoboard: kdo jde na který termín, co chybí, seznam podkladů a zprávy lékaři a sekretariátu. Jen kódy pacientů.
import { html, useState, useData, Icon, Modal, Card, PageHead, Empty, Field } from './h.js';
import * as store from '../store.js';
import { toast } from '../engine.js';
import { mdtBoard, MDT_CHECK, PROGRAM_EXAMS, prepId, prepOf, prepProgress } from '../lhuty.js';
import { profile } from './sablony.js';
import { startOfDay, addDays, copyText, plural } from '../util.js';

const fDay = new Intl.DateTimeFormat('cs-CZ', { weekday: 'long', day: 'numeric', month: 'numeric' });
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const dayLabel = (d) => cap(fDay.format(d));

export function MdtChecklist({ code, date, ceka, onClose }) {
  const cur = prepOf(code, date);
  const [checks, setChecks] = useState({ ...((cur && cur.checks) || {}) });
  const [note, setNote] = useState((cur && cur.note) || '');
  const save = async () => {
    await store.save({ ...(cur || {}), id: prepId(code, date), type: 'mdtprep', code, date, checks, note: note.trim() });
    toast('Uloženo'); onClose();
  };
  const n = MDT_CHECK.filter(([k]) => checks[k]).length;
  return html`<${Modal} title=${`${code} – podklady na onkoboard`} onClose=${onClose}
    footer=${html`<span class="muted small">${n}/${MDT_CHECK.length}</span><span class="grow" /><button type="button" class="btn ghost" onClick=${onClose}>Zrušit</button><button type="button" class="btn primary" onClick=${save}>Uložit</button>`}>
    <p class="muted small">Onkoboard ${dayLabel(new Date(date))}. Odškrtni, co je hotové.</p>
    ${MDT_CHECK.map(([k, l]) => html`<label class="check"><input type="checkbox" checked=${!!checks[k]} onChange=${(e) => setChecks({ ...checks, [k]: e.target.checked })} /> ${l}</label>`)}
    ${ceka && html`<div class="pt-warn mt-s"><${Icon} n="alert" s=${16} /> Podle Excelu se čeká na: ${ceka}</div>`}
    <p class="muted small">U programu se v Excelu sleduje: ${PROGRAM_EXAMS[code.slice(0, 2)] || '—'}. Co z toho je potřeba, určuje lékař.</p>
    <${Field} label="Poznámka (bez jmen)"><textarea rows="2" value=${note} onInput=${(e) => setNote(e.target.value)} placeholder="Např. histologie slíbená na zítra do 10:00" /></${Field}>
  </${Modal}>`;
}

function missingText(p, g) {
  const pr = prepOf(p.code, g.date);
  const miss = MDT_CHECK.filter(([k]) => !(pr && pr.checks && pr.checks[k])).map(([, l]) => l.charAt(0).toLowerCase() + l.slice(1));
  return [p.ceka ? `čeká se na: ${p.ceka}` : '', !p.ready && miss.length && miss.length < MDT_CHECK.length ? `ještě neodškrtnuto: ${miss.join('; ')}` : ''].filter(Boolean).join(' · ');
}
async function copyMsg(text) { toast((await copyText(text)) ? 'Zkopírováno – vlož do e-mailu nebo SMS' : 'Kopírování se nepovedlo'); }

function DateBlock({ g, onCheck }) {
  const me = profile();
  const ready = g.patients.filter((p) => p.ready).length;
  const past = g.at < startOfDay();
  const secretary = [`Onkoboard ${dayLabel(g.at)} – pacienti z koordinace (${me.pracoviste || 'K2'}):`, ...g.patients.map((p) => `– ${p.code} (${p.program || ''})${p.ready ? ': podklady kompletní' : ': podklady se ještě doplňují'}${p.ft ? ', fast-track' : ''}`), '', me.jmeno + ', linka ' + me.linka].join('\n');
  return html`<section class=${'mdt-block' + (past ? ' past' : '')}>
    <header class="mdt-head"><div><h3>${dayLabel(g.at)}</h3><span class="muted small">${g.patients.length} ${plural(g.patients.length, 'pacient', 'pacienti', 'pacientů')} · podklady kompletní ${ready}/${g.patients.length}</span></div>
      <span class="grow" />${!past && html`<button class="btn sm ghost" onClick=${() => copyMsg(secretary)}><${Icon} n="copy" s=${14} /> Zpráva sekretariátu</button>`}</header>
    <div class="mdt-list">${g.patients.map((p) => {
      const pr = prepProgress(p.code, g.date);
      const miss = missingText(p, g);
      return html`<div class=${'mdt-row' + (p.ready ? ' ok' : '')}>
        <span class=${'mdt-dot' + (p.ready ? ' ok' : '')}>${p.ready ? html`<${Icon} n="check" s=${14} />` : '!'}</span>
        <div class="grow min0"><div><a class="code" href=${'#/pacient/' + p.code}>${p.code}</a> <span class="muted small">${p.program}</span>${p.ft ? html` <span class="chip red">FT</span>` : ''}
          ${p.podklady === 'Ano' && html` <span class="chip">Excel: kompletní</span>`}${p.source === 'event' && html` <span class="chip">z kalendáře</span>`}</div>
          <div class="muted small">Seznam ${pr.done}/${pr.total}${miss ? ' · ' + miss : ''}</div></div>
        <div class="row gap-s mdt-actions"><button class="btn sm" onClick=${() => onCheck(p, g)}>Seznam</button>
          ${!p.ready && !past && html`<button class="btn sm ghost" title="Zkopírovat zprávu lékaři, co chybí" onClick=${() => copyMsg(`${p.code}: na onkoboard ${dayLabel(g.at)} zatím chybí ${miss || 'část podkladů'}. Doplním do …, nebo případ přesuneme? Děkuji, ${me.jmeno}`)}><${Icon} n="chat" s=${14} /> Co chybí</button>`}</div>
      </div>`;
    })}</div>
  </section>`;
}

export function OnkoboardPage({ params }) {
  useData();
  const [check, setCheck] = useState(null);
  const [showPast, setShowPast] = useState(false);
  const t0 = startOfDay();
  const all = mdtBoard(addDays(t0, -14), addDays(t0, 90));
  const upcoming = all.filter((g) => g.at >= t0), past = all.filter((g) => g.at < t0).reverse();
  const focus = params && params.d;
  const list = focus ? [...upcoming.filter((g) => g.date === focus), ...upcoming.filter((g) => g.date !== focus)] : upcoming;
  return html`<div class="page">
    <${PageHead} title="Onkoboard" sub="Kdo jde na který termín, co chybí a komu napsat. Data z Excelu a z kalendáře." />
    ${!list.length ? html`<${Empty} icon="layers" title="Žádný naplánovaný onkoboard">Termíny MDT se načítají z Excelu (Datum MDT) a z kalendáře (termín druhu Onkoboard u pacienta).</${Empty}>`
      : list.map((g) => html`<${DateBlock} key=${g.date} g=${g} onCheck=${(p, gg) => setCheck({ code: p.code, date: gg.date, ceka: p.ceka })} />`)}
    ${past.length > 0 && html`<button class="link small mt" onClick=${() => setShowPast(!showPast)}>${showPast ? 'Skrýt proběhlé' : `Proběhlé za 14 dní (${past.length})`}</button>
      ${showPast && past.map((g) => html`<${DateBlock} key=${g.date} g=${g} onCheck=${(p, gg) => setCheck({ code: p.code, date: gg.date, ceka: p.ceka })} />`)}`}
    <p class="muted small mt">Kompletní = v Excelu „Podklady na MDT kompletní: Ano“, nebo odškrtnutý celý seznam. Postup: <a href="#/prirucka/h/priprava-mdt">Příprava na MDT</a>.</p>
    ${check && html`<${MdtChecklist} ...${check} onClose=${() => setCheck(null)} />`}
  </div>`;
}

/** Karta na stránce pacienta. */
export function PatientMdt({ code }) {
  const [check, setCheck] = useState(null);
  const t0 = startOfDay();
  const g = mdtBoard(t0, addDays(t0, 90)).find((x) => x.patients.some((p) => p.code === code));
  if (!g) return null;
  const p = g.patients.find((x) => x.code === code);
  const pr = prepProgress(code, g.date);
  return html`<${Card} title="Onkoboard" icon="layers" action=${html`<a class="btn sm ghost" href=${'#/onkoboard?d=' + g.date}>Celý onkoboard</a>`}>
    <p><b>${dayLabel(g.at)}</b> · ${p.ready ? html`<span class="okc">podklady kompletní</span>` : html`<span class="red">podklady se doplňují</span>`} · seznam ${pr.done}/${pr.total}</p>
    ${p.ceka && html`<p class="muted small">Čeká se na: ${p.ceka}</p>`}
    <button class="btn sm" onClick=${() => setCheck(true)}><${Icon} n="check" s=${16} /> Seznam podkladů</button>
    ${check && html`<${MdtChecklist} code=${code} date=${g.date} ceka=${p.ceka} onClose=${() => setCheck(null)} />`}
  </${Card}>`;
}
