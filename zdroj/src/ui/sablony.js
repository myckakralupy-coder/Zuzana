// Šablony e-mailů, SMS a telefonátů: vyplnit proměnné, zkopírovat, případně otevřít v pošte. Vlastní šablony se ukládají šifrovaně.
import { html, useState, useData, Icon, Modal, Empty, Field, PageHead, Segmented } from './h.js';
import * as store from '../store.js';
import { toast } from '../engine.js';
import { TEMPLATES, VAR_LABEL, PROFILE_DEFAULTS } from '../data/templates.js';
import { copyText } from '../util.js';
import { LogEditor } from './excel.js';

export function profile() { return { ...PROFILE_DEFAULTS, ...((store.single('settings') || {}).profile || {}) }; }
function autoVars() {
  const p = profile();
  const line = String(p.linka || '').replace(/\D/g, '');
  return { moje_jmeno: p.jmeno, moje_role: p.role, moje_pracoviste: p.pracoviste, moje_linka: p.linka, moje_email: p.email,
    linka_1: line[0] || '', linka_2: line.slice(1) || '' };
}
const varsOf = (t) => [...new Set([...(t.subject || '').matchAll(/\{(\w+)\}/g), ...t.body.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))];
const fill = (s, v) => (s || '').replace(/\{(\w+)\}/g, (_, k) => (v[k] != null && v[k] !== '' ? v[k] : `{${k}}`));
const KIND = { email: 'E-mail', sms: 'SMS', call: 'Telefonát' };

export function SablonyPage() {
  useData();
  const [kind, setKind] = useState('vse');
  const [open, setOpen] = useState(null);
  const own = store.all('template');
  const ownById = new Map(own.filter((t) => t.baseId).map((t) => [t.baseId, t]));
  const list = [...TEMPLATES.map((t) => ownById.get(t.id) || t), ...own.filter((t) => !t.baseId)]
    .filter((t) => kind === 'vse' || t.kind === kind);
  const groups = {};
  for (const t of list) (groups[t.group || 'Moje'] = groups[t.group || 'Moje'] || []).push(t);
  return html`<div class="page">
    <${PageHead} title="Šablony" sub="E-maily, SMS a scénáře telefonátů. Do šablon patří jen kódy pacientů."
      actions=${html`<button class="btn" onClick=${() => setOpen({ kind: 'email', group: 'Moje', title: '', subject: '', body: '', _new: true })}><${Icon} n="plus" /> Vlastní</button>`} />
    <${Segmented} small value=${kind} onChange=${setKind} options=${[['vse', 'Vše'], ['email', 'E-maily'], ['sms', 'SMS'], ['call', 'Telefonáty']]} />
    ${Object.entries(groups).map(([g, ts]) => html`<section class="block"><div class="block-head"><h2>${g}</h2></div>
      <div class="tpl-grid">${ts.map((t) => html`<button class="tpl" onClick=${() => setOpen(t)}>
        <span class=${'type t-' + t.kind}>${KIND[t.kind]}</span><b>${t.title}</b><span class="muted small">${(t.subject || t.body).slice(0, 80)}…</span></button>`)}</div></section>`)}
    ${open && html`<${TemplateModal} t=${open} onClose=${() => setOpen(null)} />`}
  </div>`;
}

function TemplateModal({ t, onClose }) {
  const [mode, setMode] = useState(t._new ? 'edit' : 'use');
  const [vals, setVals] = useState({});
  const [draft, setDraft] = useState({ title: t.title, subject: t.subject || '', body: t.body, kind: t.kind });
  const [log, setLog] = useState(false);
  const auto = autoVars();
  const all = { ...auto, ...vals };
  const vars = varsOf(t).filter((v) => !(v in auto));
  const subject = fill(t.subject, all), body = fill(t.body, all);
  const copy = async (s) => toast((await copyText(s)) ? 'Zkopírováno' : 'Kopírování se nepovedlo');
  const saveOwn = async () => {
    const builtin = TEMPLATES.some((x) => x.id === t.id);
    const rec = t.type === 'template' ? t : { type: 'template', group: t.group || 'Moje', baseId: builtin ? t.id : null };
    await store.save({ ...rec, ...draft, type: 'template' });
    toast('Šablona uložená'); onClose();
  };
  return html`<${Modal} title=${t.title || 'Nová šablona'} onClose=${onClose} wide
    footer=${mode === 'use' ? html`<button class="btn ghost" onClick=${() => setMode('edit')}><${Icon} n="edit" s=${16} /> Upravit šablonu</button>
      ${t.type === 'template' && html`<button class="btn ghost danger" onClick=${async () => { if (confirm('Smazat vlastní verzi šablony?')) { await store.remove(t.id); onClose(); } }}>Obnovit původní / smazat</button>`}
      <span class="grow" />${t.kind !== 'call' && html`<button class="btn" onClick=${() => setLog(true)}>Zapsat kontakt</button>`}
      ${t.kind === 'email' && html`<a class="btn" href=${'mailto:?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body)}><${Icon} n="mail" s=${16} /> Otevřít v poště</a>`}
      <button class="btn primary" onClick=${() => copy(t.kind === 'email' ? body : body)}><${Icon} n="copy" s=${16} /> Kopírovat text</button>`
      : html`<span class="grow" /><button class="btn ghost" onClick=${() => (t._new ? onClose() : setMode('use'))}>Zrušit</button><button class="btn primary" onClick=${saveOwn}>Uložit šablonu</button>`}>
    ${mode === 'use' ? html`
      ${vars.length > 0 && html`<div class="grid2">${vars.map((v) => html`<${Field} label=${VAR_LABEL[v] || v}>
        ${['co_chybi', 'priprava', 'dotaz'].includes(v) ? html`<textarea rows="2" value=${vals[v] || ''} onInput=${(e) => setVals({ ...vals, [v]: e.target.value })} />`
          : html`<input value=${vals[v] || ''} onInput=${(e) => setVals({ ...vals, [v]: e.target.value })} placeholder=${v === 'pacient' ? 'MA-012' : ''} />`}</${Field}>`)}</div>`}
      ${t.subject && html`<div class="tpl-out"><div class="row between"><span class="lbl">Předmět</span><button class="btn sm ghost" onClick=${() => copy(subject)}><${Icon} n="copy" s=${14} /></button></div><div>${subject}</div></div>`}
      <div class="tpl-out"><span class="lbl">${t.kind === 'call' ? 'Scénář' : 'Text'}</span><pre>${body}</pre></div>`
    : html`
      <${Field} label="Název"><input value=${draft.title} onInput=${(e) => setDraft({ ...draft, title: e.target.value })} /></${Field}>
      <${Segmented} small value=${draft.kind} onChange=${(k) => setDraft({ ...draft, kind: k })} options=${[['email', 'E-mail'], ['sms', 'SMS'], ['call', 'Telefonát']]} />
      ${draft.kind === 'email' && html`<${Field} label="Předmět"><input value=${draft.subject} onInput=${(e) => setDraft({ ...draft, subject: e.target.value })} /></${Field}>`}
      <${Field} label="Text" hint="Proměnné ve složených závorkách, např. {pacient}, {datum}, {cas}, {misto}, {vysetreni}. Tvoje údaje: {moje_jmeno}, {moje_linka}.">
        <textarea rows="10" value=${draft.body} onInput=${(e) => setDraft({ ...draft, body: e.target.value })} /></${Field}>`}
    ${log && html`<${LogEditor} preset=${{ channel: t.kind === 'sms' ? 'Telefon' : 'E-mail', patient: vals.pacient || '' }} onClose=${() => setLog(false)} />`}
  </${Modal}>`;
}
