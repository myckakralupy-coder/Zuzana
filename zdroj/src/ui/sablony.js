// Šablony e-mailů, SMS a telefonátů: vyplnit proměnné, zkopírovat, případně otevřít v pošte. Vlastní šablony se ukládají šifrovaně.
import { html, useState, useData, Icon, Modal, Empty, Field, PageHead, Segmented } from './h.js';
import * as store from '../store.js';
import { toast } from '../engine.js';
import { TEMPLATES, VAR_LABEL, PROFILE_DEFAULTS } from '../data/templates.js';
import { copyText } from '../util.js';
import { LogEditor } from './excel.js';
import { NoteEditor } from './zapisnik.js';
import { StageChip, PrefLine, STAGE_TIP } from './adresar.js';

export function profile() { return { ...PROFILE_DEFAULTS, ...((store.single('settings') || {}).profile || {}) }; }
function autoVars() {
  const p = profile();
  const line = String(p.linka || '').replace(/\D/g, '');
  return { moje_jmeno: p.jmeno, moje_role: p.role, moje_pracoviste: p.pracoviste, moje_linka: p.linka, moje_email: p.email,
    linka_1: line[0] || '', linka_2: line.slice(1) || '' };
}
const varsOf = (t) => [...new Set([...(t.subject || '').matchAll(/\{(\w+)\}/g), ...t.body.matchAll(/\{(\w+)\}/g), ...(t.short || '').matchAll(/\{(\w+)\}/g)].map((m) => m[1]))];
/** Komu: šablony pro lékaře, telefonát lékaři a vlastní šablony. */
const forStaff = (t) => t.group === 'Lékařům' || t.id === 'c-lekar' || t.group === 'Moje';
function recipients() {
  const all = store.all('contact').filter((c) => c.name);
  const by = (a, b) => (a.name || '').localeCompare(b.name || '', 'cs');
  return { docs: all.filter((c) => c.role === 'Lékař').sort(by), other: all.filter((c) => c.role !== 'Lékař' && (c.email || c.mobile || c.workMobile || c.stage)).sort(by) };
}
const smsNumber = (c) => String((c && (c.workMobile || c.mobile)) || '').replace(/[^\d+]/g, '');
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
    ${open && html`<${TemplateModal} key=${open.id || 'new'} t=${open} onClose=${() => setOpen(null)}
      onOpenTemplate=${(id) => setOpen(list.find((x) => x.id === id) || TEMPLATES.find((x) => x.id === id) || null)} />`}
  </div>`;
}

function TemplateModal({ t, onClose, onOpenTemplate }) {
  const [mode, setMode] = useState(t._new ? 'edit' : 'use');
  const [vals, setVals] = useState({});
  const [toId, setToId] = useState('');
  const [variant, setVariant] = useState(null); // null = podle stylu příjemce
  const [remind, setRemind] = useState(false);
  const rc = toId ? store.get(toId) : null;
  const useShort = !!t.short && (variant ? variant === 'short' : !!rc && (rc.style === 'kratce' || rc.channel === 'sms'));
  const [draft, setDraft] = useState({ title: t.title, subject: t.subject || '', body: t.body, kind: t.kind });
  const [log, setLog] = useState(false);
  const auto = autoVars();
  const all = { ...auto, ...(rc ? { lekar: rc.name } : {}), ...Object.fromEntries(Object.entries(vals).filter(([, x]) => x !== '')) };
  const vars = varsOf(t).filter((v) => !(v in auto));
  const subject = fill(t.subject, all), body = fill(useShort ? t.short : t.body, all);
  const num = smsNumber(rc);
  const smsHref = num ? `sms:${num}?&body=${encodeURIComponent(body)}` : '';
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
      ${t.kind === 'email' && html`<a class="btn" href=${'mailto:' + (rc && rc.email ? rc.email : '') + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body)}><${Icon} n="mail" s=${16} /> Otevřít v poště</a>`}
      ${smsHref && (t.kind === 'sms' || rc.channel === 'sms') && html`<a class="btn" href=${smsHref}><${Icon} n="chat" s=${16} /> Otevřít SMS</a>`}
      <button class="btn primary" onClick=${() => copy(t.kind === 'email' ? body : body)}><${Icon} n="copy" s=${16} /> Kopírovat text</button>`
      : html`<span class="grow" /><button class="btn ghost" onClick=${() => (t._new ? onClose() : setMode('use'))}>Zrušit</button><button class="btn primary" onClick=${saveOwn}>Uložit šablonu</button>`}>
    ${mode === 'use' ? html`
      ${t.note && html`<p class="pt-warn"><${Icon} n="info" s=${16} /> ${t.note}</p>`}
      ${forStaff(t) && html`<${ToPicker} t=${t} toId=${toId} setToId=${(id) => { setToId(id); setVariant(null); }} rc=${rc}
        onOpenTemplate=${onOpenTemplate} onRemind=${() => setRemind(true)} />`}
      ${t.short && html`<div class="row wrap gap-s mb"><${Segmented} small value=${useShort ? 'short' : 'full'} onChange=${setVariant} options=${[['full', 'Plná verze'], ['short', 'Stručná']]} />
        ${rc && variant == null && useShort && html`<span class="muted small">Stručně, jak mu/jí vyhovuje.</span>`}</div>`}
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
    ${remind && html`<${NoteEditor} preset=${{ kind: 'Upomínka', title: `Poslat ${rc ? rc.name + ': ' : ''}${t.title}`, patient: vals.pacient || '', text: rc && rc.when ? 'Kdy se ozvat: ' + rc.when : '' }} onClose=${() => setRemind(false)} />`}
  </${Modal}>`;
}

/** Komu – ukáže, jak s člověkem spolupracovat, a poradí kanál a čas. */
function ToPicker({ t, toId, setToId, rc, onOpenTemplate, onRemind }) {
  const { docs, other } = recipients();
  if (!docs.length && !other.length) return html`<p class="muted small mb">Tip: když v Adresáři vyplníš u lékařů „Spolupráce“, ukáže se tady, jak a kdy jim psát.</p>`;
  const tip = rc && STAGE_TIP[rc.stage || ''];
  return html`<div class="to-picker">
    <label class="field"><span class="lbl">Komu (nepovinné)</span>
      <select value=${toId} onChange=${(e) => setToId(e.target.value)}>
        <option value="">— vyber z Adresáře —</option>
        ${docs.length > 0 && html`<optgroup label="Lékaři">${docs.map((c) => html`<option value=${c.id}>${c.name}${c.workplace ? ' · ' + c.workplace : ''}</option>`)}</optgroup>`}
        ${other.length > 0 && html`<optgroup label="Ostatní">${other.map((c) => html`<option value=${c.id}>${c.name}${c.role ? ' · ' + c.role : ''}</option>`)}</optgroup>`}
      </select></label>
    ${rc && html`<div class="to-box">
      <div class="row wrap gap-s"><${StageChip} s=${rc.stage} />${!rc.channel && !rc.when && !rc.style && !rc.collab && html`<span class="muted small">Zatím bez poznámek – doplníš v Adresáři.</span>`}</div>
      <${PrefLine} c=${rc} />
      ${rc.collab && html`<p class="small collab"><${Icon} n="chat" s=${14} /> ${rc.collab}</p>`}
      ${rc.channel === 'sms' && t.kind === 'email' && html`<p class="small hint-line"><${Icon} n="info" s=${14} /> Raději SMS – stručná verze se do SMS hodí. ${smsNumber(rc) ? '' : 'Číslo v Adresáři chybí.'}</p>`}
      ${rc.channel === 'telefon' && t.kind !== 'call' && html`<p class="small hint-line"><${Icon} n="info" s=${14} /> Raději telefon. <button type="button" class="link" onClick=${() => onOpenTemplate('c-lekar')}>Scénář telefonátu za 30 s</button></p>`}
      ${rc.channel === 'osobne' && html`<p class="small hint-line"><${Icon} n="info" s=${14} /> Raději osobně – text si vezmi jako tahák.</p>`}
      ${rc.channel === 'email' && t.kind === 'sms' && html`<p class="small hint-line"><${Icon} n="info" s=${14} /> Raději e-mail.</p>`}
      ${rc.when && html`<p class="small hint-line"><${Icon} n="clock" s=${14} /> Kdy se ozvat: ${rc.when} <button type="button" class="link" onClick=${onRemind}>Připomenout odeslání</button></p>`}
      ${tip && html`<p class="muted small">Další krok ve spolupráci: ${tip[0]}</p>`}
    </div>`}
  </div>`;
}
